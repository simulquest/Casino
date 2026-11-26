import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  ScratchResult,
  ScratchSymbol,
  drawScratchCells,
  evaluateScratchTicket,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface ScratchGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const ScratchGame: React.FC<ScratchGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [ticketCells, setTicketCells] = useState<[ScratchSymbol, ScratchSymbol, ScratchSymbol] | null>(null);
  const [scratched, setScratched] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [result, setResult] = useState<ScratchResult | null>(null);

  const inProgress = ticketCells !== null && result === null;
  const canBuy = !inProgress && validateBet(bet, balance).valid;

  const startTicket = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    soundEngine.playClick();
    setActiveBet(check.clampedBet);
    setTicketCells(drawScratchCells());
    setScratched([false, false, false]);
    setResult(null);
  };

  const revealCell = (index: number) => {
    if (!ticketCells || result || scratched[index]) return;
    soundEngine.playClick();
    const next: [boolean, boolean, boolean] = [...scratched] as [boolean, boolean, boolean];
    next[index] = true;
    setScratched(next);

    if (next[0] && next[1] && next[2]) {
      const outcome = evaluateScratchTicket(ticketCells, activeBet);
      setResult(outcome);
      onApplyOutcome(activeBet, outcome.payout, outcome.multiplier >= 3);
      if (outcome.won) {
        soundEngine.playWin(outcome.multiplier >= 3);
      } else {
        soundEngine.playLoss();
      }
    }
  };

  const revealAll = () => {
    if (!ticketCells || result) return;
    setScratched([true, true, true]);
    const outcome = evaluateScratchTicket(ticketCells, activeBet);
    setResult(outcome);
    onApplyOutcome(activeBet, outcome.payout, outcome.multiplier >= 3);
    if (outcome.won) {
      soundEngine.playWin(outcome.multiplier >= 3);
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160409] border-2 border-amber-400/50 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold text-amber-200/80 uppercase tracking-wider">
          <span>2 identiques : ×1.4</span>
          <span>3 × 👑 : ×8</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[0, 1, 2].map((idx) => {
            const isRevealed = scratched[idx];
            const sym = ticketCells?.[idx];
            return (
              <button
                key={idx}
                type="button"
                disabled={!ticketCells || isRevealed || result !== null}
                onClick={() => revealCell(idx)}
                data-testid={`scratch-cell-${idx}`}
                className={`h-24 rounded-xl border-2 flex flex-col items-center justify-center transition-transform ${
                  isRevealed
                    ? 'bg-[#2f0a16] border-amber-300 text-3xl shadow-inner'
                    : ticketCells
                      ? 'bg-gradient-to-br from-amber-500/85 via-amber-400/80 to-amber-600/85 border-amber-200 text-[#24060d] cursor-pointer hover:scale-[1.03] active:scale-95'
                      : 'bg-[#23060f] border-amber-400/20 text-amber-200/40 cursor-not-allowed'
                }`}
              >
                {isRevealed ? (
                  <span className="drop-shadow">{sym}</span>
                ) : ticketCells ? (
                  <>
                    <Sparkles className="w-5 h-5 mb-1" />
                    <span className="text-[11px] font-extrabold uppercase tracking-wide">Gratter</span>
                  </>
                ) : (
                  <span className="text-lg font-bold">?</span>
                )}
              </button>
            );
          })}
        </div>

        {inProgress && (
          <button
            type="button"
            onClick={revealAll}
            data-testid="scratch-reveal-all"
            className="w-full py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-[#3a0b19] hover:bg-[#521024] text-amber-200 border border-amber-400/40 cursor-pointer"
          >
            Tout gratter d’un coup
          </button>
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

      <BetControls bet={bet} balance={balance} disabled={inProgress} onChangeBet={onChangeBet} />

      <button
        type="button"
        disabled={!canBuy}
        onClick={startTicket}
        data-testid="scratch-buy"
        className="w-full py-3 rounded-xl font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-[#24060d] hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-lg"
      >
        {result ? 'Acheter un nouveau ticket' : inProgress ? 'Grattez les 3 cases…' : `Acheter un ticket (${bet} 🍬)`}
      </button>
    </div>
  );
};
