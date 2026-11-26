import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  DICE_OPTIONS,
  DiceBetChoice,
  DiceRollResult,
  evaluateDiceRoll,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface DiceGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [26, 26],
    [50, 50],
    [74, 74],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [26, 26],
    [74, 26],
    [50, 50],
    [26, 74],
    [74, 74],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const DieFace: React.FC<{ value: number; isCrimson?: boolean; rolling?: boolean }> = ({
  value,
  isCrimson = false,
  rolling = false,
}) => (
  <svg
    viewBox="0 0 100 100"
    className={`w-16 h-16 sm:w-20 sm:h-20 transition-transform duration-150 ${rolling ? 'scale-95 rotate-6' : 'scale-100'}`}
    aria-label={`Dé ${value}`}
  >
    <rect
      x="6"
      y="6"
      width="88"
      height="88"
      rx="18"
      fill={isCrimson ? '#be123c' : '#fffbeb'}
      stroke="#f5c451"
      strokeWidth="5"
    />
    {(PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1]).map(([cx, cy], i) => (
      <circle key={i} cx={cx} cy={cy} r="9" fill={isCrimson ? '#fef3c7' : '#2a0812'} />
    ))}
  </svg>
);

export const DiceGame: React.FC<DiceGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [choice, setChoice] = useState<DiceBetChoice>('high');
  const [dice, setDice] = useState<[number, number]>([4, 5]);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState<DiceRollResult | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleRoll = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || rolling) return;
    const wager = check.clampedBet;

    setRolling(true);
    setResult(null);
    soundEngine.playDiceRattle();

    const final1 = 1 + Math.floor(Math.random() * 6);
    const final2 = 1 + Math.floor(Math.random() * 6);

    let step = 0;
    intervalRef.current = window.setInterval(() => {
      step++;
      setDice([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
      if (step >= 9) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        setDice([final1, final2]);
        const outcome = evaluateDiceRoll(final1, final2, choice, wager);
        setResult(outcome);
        setRolling(false);
        onApplyOutcome(wager, outcome.payout, outcome.won && (choice === 'double' || choice === 'seven'));
        if (outcome.won) {
          soundEngine.playWin(choice === 'double' || choice === 'seven');
        } else {
          soundEngine.playLoss();
        }
      }
    }, 65);
  };

  const canRoll = !rolling && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-5 py-3 rounded-2xl bg-[#0b3b2c]/70 border-2 border-amber-400/45">
        <DieFace value={dice[0]} rolling={rolling} />
        <DieFace value={dice[1]} isCrimson rolling={rolling} />
      </div>

      {/* Choice Selector */}
      <div className="grid grid-cols-2 gap-2">
        {DICE_OPTIONS.map((opt) => {
          const selected = choice === opt.choice;
          return (
            <button
              key={opt.choice}
              type="button"
              disabled={rolling}
              onClick={() => {
                soundEngine.playClick();
                setChoice(opt.choice);
              }}
              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                selected
                  ? 'bg-amber-400 text-[#24060d] border-amber-200'
                  : 'bg-[#340915] text-amber-100 border-amber-400/25 hover:bg-[#490d1f]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-extrabold">{opt.label}</span>
                <span
                  className={`text-xs font-extrabold px-1.5 py-0.5 rounded ${
                    selected ? 'bg-[#24060d]/20 text-[#24060d]' : 'bg-amber-400/20 text-amber-300'
                  }`}
                >
                  ×{opt.multiplier}
                </span>
              </div>
              <span className={`block text-[11px] mt-0.5 ${selected ? 'text-[#24060d]/80' : 'text-rose-200/75'}`}>
                {opt.rule}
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

      <BetControls bet={bet} balance={balance} disabled={rolling} onChangeBet={onChangeBet} />

      <button
        type="button"
        disabled={!canRoll}
        onClick={handleRoll}
        className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
      >
        {rolling ? 'Lancer en cours…' : `Lancer les dés (${balance <= 0 ? 0 : bet} bonbons)`}
      </button>
    </div>
  );
};
