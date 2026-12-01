import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { CRAPS_OPTIONS, CrapsBetKind, CrapsRollResult, evaluateCrapsRoll, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface CrapsGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const CrapsGame: React.FC<CrapsGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [kind, setKind] = useState<CrapsBetKind>('pass');
  const [rolling, setRolling] = useState(false);
  const [dice, setDice] = useState<[number, number]>([4, 3]);
  const [result, setResult] = useState<CrapsRollResult | null>(null);
  const canPlay = validateBet(bet, balance).valid;

  const rollDice = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || rolling) return;
    const wager = check.clampedBet;
    setRolling(true);
    setResult(null);
    soundEngine.playDiceRattle();

    window.setTimeout(() => {
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      setDice([d1, d2]);
      const res = evaluateCrapsRoll(d1, d2, kind, wager);
      setResult(res);
      setRolling(false);
      onApplyOutcome(wager, res.payout, res.won && res.payout >= wager * 3);
      if (res.won) soundEngine.playWin(res.payout >= wager * 4);
      else soundEngine.playLoss();
    }, 520);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#240914] border-2 border-rose-400/50 space-y-4">
        <div className="flex items-center justify-center gap-5 py-1">
          {dice.map((val, idx) => (
            <div
              key={idx}
              className={`w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-200 to-amber-400 border-2 border-amber-100 text-[#24060d] font-display text-3xl font-extrabold flex items-center justify-center shadow-lg ${
                rolling ? 'animate-spin' : ''
              }`}
            >
              {rolling ? '•' : val}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {CRAPS_OPTIONS.map((opt) => {
            const active = kind === opt.kind;
            return (
              <button
                key={opt.kind}
                type="button"
                disabled={rolling}
                onClick={() => {
                  setKind(opt.kind);
                  soundEngine.playClick();
                }}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                  active ? 'bg-rose-500/25 border-rose-300' : 'bg-[#17060d] border-rose-400/25 hover:bg-[#2b0c18]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-amber-100">{opt.label}</span>
                  <span className="text-xs font-extrabold text-amber-300">×{opt.multiplier}</span>
                </div>
                <span className="block text-[10px] text-rose-200/75 mt-0.5">{opt.rule}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-testid="craps-roll"
          disabled={!canPlay || rolling}
          onClick={rollDice}
          className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-rose-500 text-white hover:bg-rose-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-95"
        >
          {rolling ? 'Les dés roulent…' : 'Lancer les Dés d’Or'}
        </button>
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

      <BetControls bet={bet} balance={balance} disabled={rolling} onChangeBet={onChangeBet} />
    </div>
  );
};
