import React, { useEffect, useRef, useState } from 'react';
import { Rocket } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { evaluateCrashCashout, generateCrashPoint, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface CrashGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const CrashGame: React.FC<CrashGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<'betting' | 'flying' | 'done'>('betting');
  const [mult, setMult] = useState<number>(1.0);
  const [activeWager, setActiveWager] = useState<number>(0);
  const [message, setMessage] = useState<string | null>(null);
  const [wonRound, setWonRound] = useState<boolean>(false);

  const crashPointRef = useRef<number>(2.0);
  const multRef = useRef<number>(1.0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const stopFlight = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const launchRocket = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;

    stopFlight();
    soundEngine.playClick();
    const cp = generateCrashPoint();
    crashPointRef.current = cp;
    multRef.current = 1.0;
    setActiveWager(wager);
    setMult(1.0);
    setWonRound(false);
    setMessage('La fusée décolle ! Éjectez-vous avant l’explosion !');
    setPhase('flying');

    timerRef.current = window.setInterval(() => {
      const next = Math.round((multRef.current + 0.08 + multRef.current * 0.03) * 100) / 100;
      if (next >= crashPointRef.current) {
        stopFlight();
        multRef.current = crashPointRef.current;
        setMult(crashPointRef.current);
        const res = evaluateCrashCashout(crashPointRef.current, crashPointRef.current + 0.01, wager);
        setWonRound(false);
        setPhase('done');
        setMessage(res.message);
        soundEngine.playLoss();
        onApplyOutcome(wager, 0, false);
      } else {
        multRef.current = next;
        setMult(next);
      }
    }, 90);
  };

  const ejectRocket = () => {
    if (phase !== 'flying') return;
    stopFlight();
    const locked = multRef.current;
    const res = evaluateCrashCashout(crashPointRef.current, locked, activeWager);
    setWonRound(res.won);
    setPhase('done');
    setMessage(res.message);
    if (res.won) {
      soundEngine.playWin(locked >= 2.2);
      onApplyOutcome(activeWager, res.payout, locked >= 2.2);
    } else {
      soundEngine.playLoss();
      onApplyOutcome(activeWager, 0, false);
    }
  };

  const canLaunch = phase !== 'flying' && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center py-6 px-4 rounded-2xl bg-[#160409] border-2 border-orange-400/50 relative overflow-hidden">
        <Rocket
          className={`w-10 h-10 mb-2 transition-transform ${
            phase === 'flying'
              ? 'text-orange-300 -translate-y-1 animate-pulse'
              : phase === 'done' && !wonRound
              ? 'text-rose-400 rotate-45'
              : 'text-amber-300'
          }`}
        />
        <span
          className={`font-display text-4xl font-extrabold tabular-nums ${
            phase === 'done' && !wonRound ? 'text-rose-400' : 'text-amber-300'
          }`}
        >
          ×{mult.toFixed(2)}
        </span>
        <span className="text-[11px] uppercase tracking-wider text-rose-200/75 mt-1">
          {phase === 'flying'
            ? `Gain potentiel : ${Math.round((activeWager || bet) * mult)} bonbons`
            : 'Multiplicateur Fusée'}
        </span>
      </div>

      {message && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            phase === 'done'
              ? wonRound
                ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
                : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
              : 'bg-[#2a0812] border-amber-400/35 text-amber-100'
          }`}
        >
          {message}
        </div>
      )}

      {phase !== 'flying' ? (
        <>
          <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
          <button
            type="button"
            disabled={!canLaunch}
            onClick={launchRocket}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            Décoller ({balance <= 0 ? 0 : bet} bonbons)
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={ejectRocket}
          className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-emerald-400 hover:bg-emerald-300 cursor-pointer shadow-[0_6px_20px_rgba(52,211,153,0.4)]"
        >
          Éjecter & Encaisser ({Math.round(activeWager * mult)} bonbons)
        </button>
      )}
    </div>
  );
};
