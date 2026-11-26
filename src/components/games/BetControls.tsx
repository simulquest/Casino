import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';

interface BetControlsProps {
  bet: number;
  balance: number;
  disabled?: boolean;
  onChangeBet: (next: number) => void;
}

const PRESETS = [5, 10, 25];

export const BetControls: React.FC<BetControlsProps> = ({ bet, balance, disabled = false, onChangeBet }) => {
  const clamp = (val: number) => Math.max(1, Math.min(Math.max(1, balance), Math.floor(val)));

  return (
    <div className="rounded-xl p-3 bg-[#1d050c] border border-amber-400/25">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs uppercase tracking-wider text-amber-200/80 font-semibold">Votre mise</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || bet <= 1 || balance <= 0}
            aria-label="Diminuer la mise"
            onClick={() => {
              soundEngine.playClick();
              onChangeBet(clamp(bet - (bet >= 20 ? 5 : 1)));
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] disabled:opacity-40 text-amber-200 border border-amber-400/30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span
            data-testid="bet-amount"
            className="min-w-[3.2rem] text-center font-extrabold text-lg tabular-nums text-amber-300"
          >
            {balance <= 0 ? 0 : bet}
          </span>

          <button
            type="button"
            disabled={disabled || bet >= balance || balance <= 0}
            aria-label="Augmenter la mise"
            onClick={() => {
              soundEngine.playClick();
              onChangeBet(clamp(bet + (bet >= 15 ? 5 : 1)));
            }}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] disabled:opacity-40 text-amber-200 border border-amber-400/30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            disabled={disabled || balance < p}
            onClick={() => {
              soundEngine.playClick();
              onChangeBet(p);
            }}
            className={`py-1.5 rounded-lg text-xs font-bold tabular-nums border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
              bet === p && balance >= p
                ? 'bg-amber-400 text-[#24060d] border-amber-300'
                : 'bg-[#340915] text-amber-100 border-amber-400/25 hover:bg-[#490d1f]'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled || balance <= 0}
          onClick={() => {
            soundEngine.playClick();
            onChangeBet(Math.max(1, balance));
          }}
          className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            bet === balance && balance > 0
              ? 'bg-amber-400 text-[#24060d] border-amber-300'
              : 'bg-[#340915] text-amber-100 border-amber-400/25 hover:bg-[#490d1f]'
          }`}
        >
          Max
        </button>
      </div>
    </div>
  );
};
