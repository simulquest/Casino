import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  CUPS_MULTIPLIER,
  CupsResult,
  evaluateCupsPick,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface CupsGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const CupsGame: React.FC<CupsGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<'idle' | 'shuffling' | 'pick' | 'revealed'>('idle');
  const [winningCup, setWinningCup] = useState<number>(1);
  const [activeBet, setActiveBet] = useState<number>(0);
  const [result, setResult] = useState<CupsResult | null>(null);
  const [shuffleStep, setShuffleStep] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const canStart = (phase === 'idle' || phase === 'revealed') && validateBet(bet, balance).valid;

  const handleStartRound = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    soundEngine.playClick();
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];

    setActiveBet(check.clampedBet);
    setResult(null);
    setPhase('shuffling');
    setWinningCup(Math.floor(Math.random() * 3));

    setShuffleStep(1);
    timersRef.current.push(
      window.setTimeout(() => setShuffleStep(2), 180),
      window.setTimeout(() => setShuffleStep(3), 360),
      window.setTimeout(() => {
        setShuffleStep(0);
        setPhase('pick');
      }, 540),
    );
  };

  const handlePickCup = (index: number) => {
    if (phase !== 'pick') return;
    const res = evaluateCupsPick(winningCup, index, activeBet);
    setResult(res);
    setPhase('revealed');
    onApplyOutcome(activeBet, res.payout, res.won);
    if (res.won) {
      soundEngine.playWin(true);
    } else {
      soundEngine.playLoss();
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160409] border-2 border-amber-400/50 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-bold text-amber-200/80 uppercase tracking-wider">
          <span>3 Cloches Caramel</span>
          <span>Gain ×{CUPS_MULTIPLIER}</span>
        </div>

        <div className="grid grid-cols-3 gap-3 py-2">
          {[0, 1, 2].map((idx) => {
            const lifted = phase === 'revealed';
            const hasPearl = lifted && result?.winningCup === idx;
            const isPicked = result?.pickedCup === idx;
            const swayOffset =
              phase === 'shuffling' ? ((idx + shuffleStep) % 3 - 1) * 10 : 0;

            return (
              <button
                key={idx}
                type="button"
                disabled={phase !== 'pick'}
                onClick={() => handlePickCup(idx)}
                data-testid={`cup-${idx}`}
                style={{ transform: `translateX(${swayOffset}px)` }}
                className={`relative flex flex-col items-center justify-end h-28 rounded-xl border-2 p-2 transition-all ${
                  phase === 'pick'
                    ? 'bg-[#2a0812] border-amber-400/60 hover:border-amber-300 hover:bg-[#3e0d1d] cursor-pointer'
                    : isPicked
                      ? result?.won
                        ? 'bg-emerald-950/85 border-emerald-400'
                        : 'bg-rose-950/85 border-rose-400'
                      : 'bg-[#22060e] border-amber-400/25 cursor-default'
                }`}
              >
                {/* Bell dome SVG */}
                <svg
                  viewBox="0 0 48 42"
                  className={`w-12 h-11 transition-transform duration-300 ${
                    lifted ? '-translate-y-4' : ''
                  }`}
                  aria-hidden="true"
                >
                  <circle cx="24" cy="7" r="4" fill="#fde047" />
                  <path
                    d="M10 34 C10 15, 38 15, 38 34 Z"
                    fill="#d97706"
                    stroke="#fbbf24"
                    strokeWidth="2.4"
                  />
                  <rect x="7" y="34" width="34" height="4.5" rx="2" fill="#f59e0b" />
                </svg>

                {lifted && (
                  <span className="text-base leading-none -mt-2 mb-1">
                    {hasPearl ? '💎' : '—'}
                  </span>
                )}
                <span className="text-[11px] font-extrabold text-amber-200">
                  Cloche #{idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs text-rose-200/80">
          {phase === 'idle' && 'Lancez le mélange puis choisissez la cloche abritant la perle.'}
          {phase === 'shuffling' && 'Mélange des cloches en cours…'}
          {phase === 'pick' && 'Touchez une cloche pour la soulever !'}
          {phase === 'revealed' && 'Relancez une manche quand vous êtes prêt.'}
        </p>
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

      <BetControls
        bet={bet}
        balance={balance}
        disabled={phase === 'shuffling' || phase === 'pick'}
        onChangeBet={onChangeBet}
      />

      <button
        type="button"
        disabled={!canStart}
        onClick={handleStartRound}
        data-testid="cups-start"
        className="w-full py-3 rounded-xl font-extrabold text-sm uppercase tracking-wider bg-gradient-to-r from-pink-500 via-rose-400 to-amber-400 text-[#24060d] hover:brightness-105 active:scale-[0.99] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer shadow-lg"
      >
        {phase === 'pick' ? 'Choisissez une cloche…' : `Mélanger les cloches (${bet} 🍬)`}
      </button>
    </div>
  );
};
