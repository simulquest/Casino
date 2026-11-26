import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  KenoResult,
  drawKenoNumbers,
  evaluateKenoDraw,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface KenoGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

const GRID_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const KenoGame: React.FC<KenoGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [picked, setPicked] = useState<number[]>([3, 7, 11]);
  const [result, setResult] = useState<KenoResult | null>(null);

  const canDraw = picked.length === 3 && validateBet(bet, balance).valid;

  const toggleNumber = (num: number) => {
    soundEngine.playClick();
    setResult(null);
    setPicked((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), num];
      }
      return [...prev, num];
    });
  };

  const handleDraw = () => {
    if (picked.length !== 3) return;
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;
    const drawn = drawKenoNumbers();
    const res = evaluateKenoDraw(picked, drawn, wager);
    setResult(res);
    onApplyOutcome(wager, res.payout, res.matches >= 2);
    if (res.won) {
      soundEngine.playWin(res.matches >= 2);
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-[#160409] border-2 border-emerald-400/45 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-200/85 uppercase tracking-wider">
          <span>Choisissez 3 numéros ({picked.length}/3)</span>
          <span>3/3 : ×10</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {GRID_NUMBERS.map((num) => {
            const isPicked = picked.includes(num);
            const isDrawn = result?.drawnNumbers.includes(num) ?? false;
            const isHit = isPicked && isDrawn;

            return (
              <button
                key={num}
                type="button"
                onClick={() => toggleNumber(num)}
                data-testid={`keno-num-${num}`}
                className={`py-2.5 rounded-xl font-extrabold text-sm tabular-nums border-2 cursor-pointer transition-transform active:scale-95 ${
                  isHit
                    ? 'bg-emerald-500 text-[#052e16] border-amber-300 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                    : isDrawn
                      ? 'bg-amber-400/25 text-amber-200 border-amber-400'
                      : isPicked
                        ? 'bg-amber-400 text-[#24060d] border-amber-200'
                        : 'bg-[#260711] text-rose-100 border-amber-400/25 hover:border-amber-300/60'
                }`}
              >
                {num}
              </button>
            );
          })}
        </div>

        {result && (
          <div className="flex items-center justify-center gap-2 text-xs text-amber-200">
            <span>Tirage :</span>
            {result.drawnNumbers.map((d) => (
              <span
                key={d}
                className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 text-[#24060d] font-extrabold tabular-nums"
              >
                {d}
              </span>
            ))}
          </div>
        )}
      </div>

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

      <button
        type="button"
        disabled={!canDraw}
        onClick={handleDraw}
        data-testid="keno-draw"
        className="w-full py-3 rounded-xl font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300 text-[#052e16] hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-lg"
      >
        Lancer le tirage ({bet} 🍬)
      </button>
    </div>
  );
};
