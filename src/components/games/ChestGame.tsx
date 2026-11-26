import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  ChestResult,
  evaluateChestPick,
  generateChestMultipliers,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface ChestGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const ChestGame: React.FC<ChestGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [result, setResult] = useState<ChestResult | null>(null);
  const canPick = validateBet(bet, balance).valid;

  const handlePickChest = (index: number) => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;

    const multipliers = generateChestMultipliers();
    const res = evaluateChestPick(multipliers, index, wager);
    setResult(res);
    onApplyOutcome(wager, res.payout, res.multiplier >= 3);

    if (res.won) {
      soundEngine.playWin(res.multiplier >= 3);
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#160409] border-2 border-amber-400/50">
        {[0, 1, 2].map((idx) => {
          const revealed = result !== null;
          const isPicked = result?.pickedIndex === idx;
          const mult = result ? result.multipliers[idx] : null;
          return (
            <button
              key={idx}
              type="button"
              disabled={!canPick}
              onClick={() => handlePickChest(idx)}
              className={`flex flex-col items-center justify-center py-4 px-2 rounded-xl border-2 cursor-pointer transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
                isPicked
                  ? mult && mult > 0
                    ? 'bg-emerald-950/90 border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.35)]'
                    : 'bg-rose-950/90 border-rose-400'
                  : 'bg-[#2a0812] border-amber-400/35 hover:border-amber-300 hover:bg-[#3d0d1c]'
              }`}
            >
              <svg viewBox="0 0 48 42" className="w-11 h-10 mb-1.5" aria-hidden="true">
                <rect x="6" y="16" width="36" height="22" rx="4" fill="#92400e" stroke="#fbbf24" strokeWidth="2.5" />
                <path d="M6 17 C6 7, 42 7, 42 17 Z" fill="#b45309" stroke="#fbbf24" strokeWidth="2.5" />
                <rect x="20" y="15" width="8" height="10" rx="2" fill="#fde047" />
              </svg>
              <span className="text-xs font-extrabold text-amber-200">
                {revealed ? (mult === 0 ? 'Vide (×0)' : `×${mult}`) : `Coffre #${idx + 1}`}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-rose-200/80">
        Touchez directement un coffre pour miser <strong className="text-amber-300">{balance <= 0 ? 0 : bet} bonbons</strong> et ouvrir le trésor.
      </p>

      {result && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            result.won
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {result.message}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
    </div>
  );
};
