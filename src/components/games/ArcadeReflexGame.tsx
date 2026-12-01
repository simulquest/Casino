import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  ARCADE_LEVEL_MULTIPLIERS,
  ARCADE_MAX_LEVEL,
  evaluateArcadeStop,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface ArcadeReflexGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

type Phase = 'idle' | 'running' | 'levelup' | 'failed' | 'cashed';

export const ArcadeReflexGame: React.FC<ArcadeReflexGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [level, setLevel] = useState(1);
  const [banked, setBanked] = useState(0);
  const [marker, setMarker] = useState(0);
  const [lastResult, setLastResult] = useState<{ success: boolean; level: number } | null>(null);
  const markerRef = useRef(0);
  const dirRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>('idle');
  phaseRef.current = phase;
  const levelRef = useRef(1);
  levelRef.current = level;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startRun = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    setLevel(1);
    setBanked(0);
    setLastResult(null);
    setPhase('running');
    dirRef.current = 1;
    markerRef.current = -1;
    soundEngine.playOpenBooth();
  };

  // Oscillation du curseur
  useEffect(() => {
    if (phase !== 'running') return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = 1.15 + levelRef.current * 0.32;
      markerRef.current += dirRef.current * speed * dt;
      if (markerRef.current > 1) {
        markerRef.current = 1;
        dirRef.current = -1;
      } else if (markerRef.current < -1) {
        markerRef.current = -1;
        dirRef.current = 1;
      }
      setMarker(markerRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [phase]);

  const stopAttempt = () => {
    if (phase !== 'running') return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    const res = evaluateArcadeStop(levelRef.current, markerRef.current);
    setLastResult({ success: res.success, level: res.level });
    if (res.success) {
      setBanked(res.bankedMultiplier);
      soundEngine.playTick(1 + res.level * 0.2);
      if (res.level >= ARCADE_MAX_LEVEL) {
        finishRun(res.bankedMultiplier, true);
      } else {
        setPhase('levelup');
        window.setTimeout(() => {
          setLevel((l) => l + 1);
          setPhase('running');
        }, 850);
      }
    } else {
      soundEngine.playLoss();
      finishRun(0, false);
    }
  };

  const finishRun = (multiplier: number, big: boolean) => {
    const check = validateBet(bet, balance);
    const wager = check.valid ? check.clampedBet : bet;
    const payout = Math.round(wager * multiplier);
    onApplyOutcome(wager, payout, big && multiplier >= 2);
    setPhase(multiplier > 0 ? 'cashed' : 'failed');
  };

  const cashOut = () => {
    if (phase !== 'levelup') return;
    finishRun(banked, banked >= 2);
    soundEngine.playWin(banked >= 3);
  };

  const zoneWidth = (() => {
    const widths = [0.22, 0.18, 0.145, 0.11, 0.08];
    return widths[Math.min(level - 1, widths.length - 1)] * 100;
  })();

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#0a1428] border-2 border-sky-400/50 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-sky-200">Niveau <span className="text-amber-300 tabular-nums">{level}</span>/{ARCADE_MAX_LEVEL}</span>
          <span className="text-sky-200">Cagnotte ×<span className="text-amber-300 tabular-nums">{banked.toFixed(1)}</span></span>
        </div>

        {/* Piste du curseur */}
        <div className="relative h-12 rounded-xl bg-[#060b18] border border-sky-300/30 overflow-hidden">
          <div
            className="absolute top-0 h-full bg-amber-400/35 border-x-2 border-amber-300"
            style={{ left: `${50 - zoneWidth / 2}%`, width: `${zoneWidth}%` }}
          />
          <div
            data-testid="arcade-marker"
            className="absolute top-1 w-1.5 h-10 rounded-full bg-rose-400 shadow-[0_0_10px_rgba(251,113,133,0.9)]"
            style={{ left: `calc(${50 + marker * 48}% - 3px)` }}
          />
        </div>

        {phase === 'running' && (
          <button
            type="button"
            data-testid="arcade-stop"
            onClick={stopAttempt}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-rose-500 text-white hover:bg-rose-400 cursor-pointer transition-transform active:scale-95"
          >
            STOP !
          </button>
        )}
        {phase === 'levelup' && (
          <button
            type="button"
            onClick={cashOut}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-emerald-500 text-white hover:bg-emerald-400 cursor-pointer"
          >
            Encaisser ×{banked.toFixed(1)}
          </button>
        )}
        {(phase === 'idle' || phase === 'failed' || phase === 'cashed') && (
          <button
            type="button"
            data-testid="arcade-start"
            disabled={!validateBet(bet, balance).valid}
            onClick={startRun}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-sky-500 text-white hover:bg-sky-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            Lancer la manche ({ARCADE_LEVEL_MULTIPLIERS[level - 1]}× au niveau {level})
          </button>
        )}
      </div>

      {lastResult && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            lastResult.success
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {lastResult.success
            ? `Niveau ${lastResult.level} réussi ! Multiplicateur sécurisé : ×${banked.toFixed(1)}`
            : `Raté au niveau ${lastResult.level} ! La manche est perdue...`}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={phase === 'running' || phase === 'levelup'} onChangeBet={onChangeBet} />
    </div>
  );
};
