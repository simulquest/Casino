import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  CoinFlipResult,
  CoinSide,
  evaluateCoinFlip,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface CoinFlipGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const CoinFlipGame: React.FC<CoinFlipGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [choice, setChoice] = useState<CoinSide>('crown');
  const [result, setResult] = useState<CoinFlipResult | null>(null);
  const [flipCount, setFlipCount] = useState(0);

  const canFlip = validateBet(bet, balance).valid;

  const handleFlip = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;
    const landed: CoinSide = Math.random() < 0.5 ? 'crown' : 'diamond';
    const res = evaluateCoinFlip(choice, landed, wager);
    setFlipCount((c) => c + 1);
    setResult(res);
    onApplyOutcome(wager, res.payout, res.won);
    if (res.won) {
      soundEngine.playWin(false);
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160409] border-2 border-amber-400/50 flex flex-col items-center gap-4">
        <div
          key={flipCount}
          className="w-24 h-24 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-amber-600 border-4 border-amber-100 flex flex-col items-center justify-center shadow-[0_0_28px_rgba(251,191,36,0.4)]"
        >
          <span className="text-3xl leading-none">
            {result ? (result.landed === 'crown' ? '👑' : '💎') : choice === 'crown' ? '👑' : '💎'}
          </span>
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#24060d] mt-1">
            {result ? (result.landed === 'crown' ? 'Couronne' : 'Diamant') : 'Louis d’Or'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 w-full">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setChoice('crown');
            }}
            data-testid="coin-crown"
            className={`py-2.5 px-3 rounded-xl font-bold text-xs border-2 cursor-pointer flex items-center justify-center gap-1.5 ${
              choice === 'crown'
                ? 'bg-amber-400 text-[#24060d] border-amber-200'
                : 'bg-[#290813] text-amber-100 border-amber-400/30 hover:border-amber-300'
            }`}
          >
            <span>👑</span>
            <span>Couronne (×1.95)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setChoice('diamond');
            }}
            data-testid="coin-diamond"
            className={`py-2.5 px-3 rounded-xl font-bold text-xs border-2 cursor-pointer flex items-center justify-center gap-1.5 ${
              choice === 'diamond'
                ? 'bg-amber-400 text-[#24060d] border-amber-200'
                : 'bg-[#290813] text-amber-100 border-amber-400/30 hover:border-amber-300'
            }`}
          >
            <span>💎</span>
            <span>Diamant (×1.95)</span>
          </button>
        </div>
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
        disabled={!canFlip}
        onClick={handleFlip}
        data-testid="coin-flip-btn"
        className="w-full py-3 rounded-xl font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-[#24060d] hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-lg"
      >
        Lancer la pièce ({bet} 🍬)
      </button>
    </div>
  );
};
