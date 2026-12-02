import React from 'react';
import { Award, CheckCircle2, Gift, Sparkles, Trophy, X } from 'lucide-react';
import {
  QUEST_DEFINITIONS,
  PlayerProgressionState,
  computeDailyGiftReward,
  getQuestProgressValue,
  getStreakBonusPct,
  getVipRank,
  isDailyGiftReady,
} from '../game/progression';
import { CandyCoinIcon } from './CandyIcons';
import { MobilePanelNav, NavigableMobilePanel } from './MobilePanelNav';

interface PassportModalProps {
  progression: PlayerProgressionState;
  openedChestsCount: number;
  claimableQuestsCount?: number;
  onSwitchPanel?: (panel: NavigableMobilePanel) => void;
  onClaimDailyGift: () => void;
  onClaimQuest: (questId: string) => void;
  onClose: () => void;
}

export const PassportModal: React.FC<PassportModalProps> = ({
  progression,
  openedChestsCount,
  claimableQuestsCount = 0,
  onSwitchPanel,
  onClaimDailyGift,
  onClaimQuest,
  onClose,
}) => {
  const vip = getVipRank(progression.totalWon);
  const streakBonus = getStreakBonusPct(progression.winStreak);
  const dailyReady = isDailyGiftReady(progression.lastDailyGiftAt);
  const dailyReward = computeDailyGiftReward(progression.dailyStreak, progression.totalWon);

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
        aria-labelledby="passport-title"
        data-testid="passport-modal"
        className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(24, 6, 12, 0.98)',
          border: '2px solid rgba(245, 196, 81, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {onSwitchPanel && (
          <MobilePanelNav
            active="passport"
            claimableCount={claimableQuestsCount}
            dailyReady={dailyReady}
            onSelect={onSwitchPanel}
          />
        )}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-amber-300/80 font-bold">
              Passeport du Palais
            </span>
            <h2 id="passport-title" className="font-display text-2xl font-extrabold text-amber-300">
              Rang VIP, Défis & Bonus
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer le carnet"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* VIP Rank & Streak Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <div className="p-4 rounded-xl bg-[#340a16] border border-amber-400/35">
            <div className="flex items-center justify-between mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200/80">
                <Award className="w-4 h-4 text-amber-300" />
                Rang VIP Actuel
              </span>
              <span className="text-xs font-extrabold tabular-nums text-emerald-300">
                +{vip.current.payoutBonusPct}% sur gains
              </span>
            </div>
            <div className="text-lg font-extrabold" style={{ color: vip.current.color }}>
              {vip.current.title}
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-[#1a050c] overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{ width: `${Math.round(vip.progressRatio * 100)}%` }}
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-rose-200/75">
              <span>Gains cumulés : {progression.totalWon}</span>
              <span>{vip.next ? `Prochain : ${vip.next.minTotalWon}` : 'Rang Maximal'}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#340a16] border border-amber-400/35 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200/80">
                  <Gift className="w-4 h-4 text-amber-300" />
                  Cadeau Quotidien
                </span>
                <span className="text-[11px] tabular-nums text-amber-200/75">
                  Série : {progression.dailyStreak} j
                </span>
              </div>
              <p className="text-xs text-rose-100/80 mb-3">
                Récompense actuelle : <strong className="text-amber-300 tabular-nums">+{dailyReward} bonbons</strong>
              </p>
            </div>
            <button
              type="button"
              data-testid="claim-daily-gift"
              disabled={!dailyReady}
              onClick={onClaimDailyGift}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold transition-colors ${
                dailyReady
                  ? 'bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer'
                  : 'bg-[#22060e] text-amber-200/50 border border-amber-400/20 cursor-not-allowed'
              }`}
            >
              {dailyReady ? `Réclamer +${dailyReward} bonbons` : 'Déjà réclamé pour ce cycle'}
            </button>
          </div>
        </div>

        {/* Live Stats Strip */}
        <div className="grid grid-cols-4 gap-2 mb-5 text-center">
          <div className="p-2.5 rounded-xl bg-[#2a0712] border border-amber-400/20">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/70">Série</span>
            <strong className="text-base font-extrabold tabular-nums text-amber-300">
              {progression.winStreak} {streakBonus > 0 ? `(+${streakBonus}%)` : ''}
            </strong>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2a0712] border border-amber-400/20">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/70">Record Gain</span>
            <strong className="text-base font-extrabold tabular-nums text-emerald-300">{progression.biggestWin}</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2a0712] border border-amber-400/20">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/70">Parties</span>
            <strong className="text-base font-extrabold tabular-nums text-amber-100">{progression.totalRounds}</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-[#2a0712] border border-amber-400/20">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/70">Cristaux</span>
            <strong className="text-base font-extrabold tabular-nums text-cyan-300">
              {progression.pickupsCollected}
            </strong>
          </div>
        </div>

        {/* 8 Palace Quests */}
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-4 h-4 text-amber-300" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-200">
            Défis du Candy Casino ({progression.claimedQuests.length}/{QUEST_DEFINITIONS.length})
          </h3>
        </div>

        <div className="space-y-2.5">
          {QUEST_DEFINITIONS.map((q) => {
            const currentVal = getQuestProgressValue(q, progression, openedChestsCount);
            const clamped = Math.min(q.target, currentVal);
            const completed = currentVal >= q.target;
            const claimed = progression.claimedQuests.includes(q.id);
            const pct = Math.round((clamped / q.target) * 100);

            return (
              <div
                key={q.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-[#310915] border border-amber-400/25"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-amber-100">{q.title}</span>
                    <span className="text-xs font-semibold tabular-nums text-amber-300/90">
                      {clamped}/{q.target}
                    </span>
                  </div>
                  <p className="text-xs text-rose-200/75 mt-0.5">{q.description}</p>
                  <div className="mt-2 h-1.5 rounded-full bg-[#19040b] overflow-hidden">
                    <div
                      className={`h-full transition-all ${claimed ? 'bg-emerald-400' : 'bg-amber-400'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="shrink-0">
                  {claimed ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Réclamé
                    </span>
                  ) : completed ? (
                    <button
                      type="button"
                      data-testid={`claim-quest-${q.id}`}
                      onClick={() => onClaimQuest(q.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-emerald-400 text-[#052e16] hover:bg-emerald-300 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Réclamer +{q.reward}
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-amber-200/70 tabular-nums">
                      <CandyCoinIcon className="w-4 h-4" />
                      +{q.reward}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
