import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { PlayingCard, WarDuelResult, drawPlayingCard, evaluateWarDuel, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface WarGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

function CardFace({ card, hidden }: { card: PlayingCard | null; hidden?: boolean }) {
  if (!card) {
    return (
      <div className="w-16 h-24 rounded-xl bg-[#24060d] border-2 border-dashed border-amber-400/30 flex items-center justify-center text-amber-200/40 text-2xl">
        ?
      </div>
    );
  }
  if (hidden) {
    return (
      <div className="w-16 h-24 rounded-xl bg-gradient-to-br from-[#7f1d1d] to-[#450a0a] border-2 border-amber-400/50 flex items-center justify-center text-amber-300 text-xl">
        ★
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div
      className={`w-16 h-24 rounded-xl bg-[#fff5eb] border-2 shadow-lg flex flex-col items-center justify-center ${
        isRed ? 'text-rose-600' : 'text-slate-800'
      }`}
    >
      <span className="text-2xl font-extrabold leading-none">{card.rank}</span>
      <span className="text-3xl leading-tight">{card.suit}</span>
    </div>
  );
}

export const WarGame: React.FC<WarGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [result, setResult] = useState<WarDuelResult | null>(null);
  const [dealing, setDealing] = useState(false);
  const canPlay = validateBet(bet, balance).valid;

  const playRound = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || dealing) return;
    const wager = check.clampedBet;
    setDealing(true);
    setResult(null);
    soundEngine.playCardFlip();

    window.setTimeout(() => {
      const playerCard = drawPlayingCard();
      const dealerCard = drawPlayingCard();
      const res = evaluateWarDuel(playerCard, dealerCard, wager);
      setResult(res);
      setDealing(false);
      onApplyOutcome(wager, res.payout, res.status === 'win');
      if (res.status === 'win') soundEngine.playWin(true);
      else if (res.status === 'tie') soundEngine.playClick();
      else soundEngine.playLoss();
    }, 520);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160409] border-2 border-pink-400/45 space-y-4">
        <div className="flex items-center justify-center gap-6">
          <div className="text-center">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/75 mb-2">Vous</span>
            <CardFace card={result?.playerCard ?? null} hidden={dealing} />
          </div>
          <span className="font-display text-xl font-extrabold text-amber-300">VS</span>
          <div className="text-center">
            <span className="block text-[10px] uppercase tracking-wider text-rose-200/75 mb-2">Croupier</span>
            <CardFace card={result?.dealerCard ?? null} hidden={dealing} />
          </div>
        </div>

        <button
          type="button"
          data-testid="war-deal"
          disabled={!canPlay || dealing}
          onClick={playRound}
          className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-pink-500 text-[#24060d] hover:bg-pink-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-95"
        >
          {dealing ? 'Distribution...' : 'Tirer une carte (×2)'}
        </button>
      </div>

      {result && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            result.status === 'win'
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : result.status === 'tie'
                ? 'bg-amber-950/75 border-amber-400/45 text-amber-200'
                : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {result.message}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={dealing} onChangeBet={onChangeBet} />
    </div>
  );
};
