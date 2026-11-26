import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { RpsMove, RpsOutcome, evaluateRpsDuel, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface RpsGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

const MOVES: Array<{ id: RpsMove; label: string; beats: string }> = [
  { id: 'rock', label: 'Rocher Praline', beats: 'Bat Sucre' },
  { id: 'paper', label: 'Gaufre Dorée', beats: 'Bat Rocher' },
  { id: 'scissors', label: 'Sucre Filé', beats: 'Bat Gaufre' },
];

function labelForMove(m: RpsMove): string {
  return MOVES.find((x) => x.id === m)?.label ?? m;
}

export const RpsGame: React.FC<RpsGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [outcome, setOutcome] = useState<RpsOutcome | null>(null);
  const canPlay = validateBet(bet, balance).valid;

  const playMove = (move: RpsMove) => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;

    const pool: RpsMove[] = ['rock', 'paper', 'scissors'];
    const dealerMove = pool[Math.floor(Math.random() * 3)];
    const res = evaluateRpsDuel(move, dealerMove, wager);
    setOutcome(res);
    onApplyOutcome(wager, res.payout, res.status === 'win');

    if (res.status === 'win') {
      soundEngine.playWin(true);
    } else if (res.status === 'tie') {
      soundEngine.playClick();
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160409] border-2 border-purple-400/45 space-y-3">
        {outcome ? (
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-[#2a0812] border border-amber-400/35">
              <span className="block text-[10px] uppercase tracking-wider text-rose-200/75">Votre Coup</span>
              <span className="font-bold text-sm text-amber-200">{labelForMove(outcome.playerMove)}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#2a0812] border border-purple-400/35">
              <span className="block text-[10px] uppercase tracking-wider text-rose-200/75">Croupier</span>
              <span className="font-bold text-sm text-purple-200">{labelForMove(outcome.dealerMove)}</span>
            </div>
          </div>
        ) : (
          <p className="text-center text-xs text-rose-200/80">
            Choisissez votre carte tactique pour défier le croupier (Gain ×2.1) :
          </p>
        )}

        <div className="grid grid-cols-3 gap-2">
          {MOVES.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={!canPlay}
              onClick={() => playMove(m.id)}
              className="py-3 px-2 rounded-xl bg-[#340b1b] hover:bg-[#4b1027] border border-purple-300/40 text-center cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-95"
            >
              <span className="block text-xs font-extrabold text-amber-200">{m.label}</span>
              <span className="block text-[10px] text-purple-200/80 mt-0.5">{m.beats}</span>
            </button>
          ))}
        </div>
      </div>

      {outcome && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            outcome.status === 'win'
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : outcome.status === 'tie'
              ? 'bg-amber-950/75 border-amber-400/45 text-amber-200'
              : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {outcome.message}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
    </div>
  );
};
