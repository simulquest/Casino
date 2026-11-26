import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  ROULETTE_OPTIONS,
  RouletteChoice,
  RouletteResult,
  evaluateRouletteSpin,
  getRouletteColor,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface RouletteGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const RouletteGame: React.FC<RouletteGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [choice, setChoice] = useState<RouletteChoice>('red');
  const [displayPocket, setDisplayPocket] = useState<number>(7);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<RouletteResult | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current !== null) clearInterval(intervalRef.current);
    };
  }, []);

  const handleSpin = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || spinning) return;
    const wager = check.clampedBet;

    setSpinning(true);
    setResult(null);
    soundEngine.playClick();

    const finalPocket = Math.floor(Math.random() * 37);
    let ticks = 0;

    intervalRef.current = window.setInterval(() => {
      ticks++;
      soundEngine.playTick(0.9 + (ticks % 4) * 0.08);
      setDisplayPocket((ticks * 7 + finalPocket) % 37);

      if (ticks >= 14) {
        if (intervalRef.current !== null) clearInterval(intervalRef.current);
        intervalRef.current = null;
        setDisplayPocket(finalPocket);
        const res = evaluateRouletteSpin(finalPocket, choice, wager);
        setResult(res);
        setSpinning(false);
        onApplyOutcome(wager, res.payout, res.won && choice === 'zero');
        if (res.won) {
          soundEngine.playWin(choice === 'zero');
        } else {
          soundEngine.playLoss();
        }
      }
    }, 75);
  };

  const pocketColor = getRouletteColor(displayPocket);
  const canSpin = !spinning && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      {/* Roulette Pocket Display */}
      <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#160409] border-2 border-amber-400/50">
        <div
          className={`w-20 h-20 rounded-full flex items-center justify-center border-4 border-amber-400 shadow-lg transition-transform ${
            spinning ? 'scale-105' : ''
          } ${
            pocketColor === 'green'
              ? 'bg-emerald-700'
              : pocketColor === 'red'
                ? 'bg-rose-700'
                : 'bg-neutral-900'
          }`}
        >
          <span className="font-display text-3xl font-extrabold text-amber-100 tabular-nums">
            {displayPocket}
          </span>
        </div>
        <span className="mt-2 text-xs uppercase tracking-widest font-bold text-amber-200/80">
          {pocketColor === 'green' ? 'Zéro Vert' : pocketColor === 'red' ? 'Numéro Rouge' : 'Numéro Noir'}
        </span>
      </div>

      {/* Choice Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {ROULETTE_OPTIONS.map((opt) => {
          const active = choice === opt.choice;
          return (
            <button
              key={opt.choice}
              type="button"
              disabled={spinning}
              onClick={() => {
                soundEngine.playClick();
                setChoice(opt.choice);
              }}
              className={`py-2 px-2 rounded-xl border text-center cursor-pointer transition-colors ${
                active
                  ? 'bg-amber-400 text-[#24060d] border-amber-200 font-extrabold'
                  : 'bg-[#2a0812] text-amber-100 border-amber-400/30 hover:bg-[#3e0d1c]'
              }`}
            >
              <span className="block text-xs font-bold">{opt.label}</span>
              <span className={`block text-[10px] ${active ? 'text-[#24060d]/85' : 'text-amber-300'}`}>
                ×{opt.multiplier}
              </span>
            </button>
          );
        })}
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

      <BetControls bet={bet} balance={balance} disabled={spinning} onChangeBet={onChangeBet} />

      <button
        type="button"
        disabled={!canSpin}
        onClick={handleSpin}
        className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
      >
        {spinning ? 'La bille tourne…' : `Lancer la bille (${balance <= 0 ? 0 : bet} bonbons)`}
      </button>
    </div>
  );
};
