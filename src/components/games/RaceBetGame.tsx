import React, { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { RaceBetResult, RACE_BET_RUNNERS, evaluateRaceBet, pickRaceBetWinner, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface RaceBetGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

type Phase = 'picking' | 'racing' | 'result';

interface RunnerState {
  id: string;
  progress: number; // 0..1
  finished: boolean;
  finishTime: number;
}

export const RaceBetGame: React.FC<RaceBetGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [phase, setPhase] = useState<Phase>('picking');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [runners, setRunners] = useState<RunnerState[]>(() => RACE_BET_RUNNERS.map((r) => ({ id: r.id, progress: 0, finished: false, finishTime: 0 })));
  const [result, setResult] = useState<RaceBetResult | null>(null);
  const rafRef = useRef<number | null>(null);
  const pickedRef = useRef<string | null>(null);
  pickedRef.current = pickedId;

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startRace = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || !pickedId) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    const wager = check.clampedBet;
    const betPicked = pickedId;
    setResult(null);
    const initial = RACE_BET_RUNNERS.map((r) => ({ id: r.id, progress: 0, finished: false, finishTime: 0 }));
    setRunners(initial);
    setPhase('racing');
    soundEngine.playDash();

    const startTime = performance.now();
    let lastNow = startTime;
    const winnerId = pickRaceBetWinner();
    const stateList: RunnerState[] = initial.map((r) => ({ ...r }));
    let doneDispatched = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastNow) / 1000));
      lastNow = now;
      const elapsed = (now - startTime) / 1000;

      for (let i = 0; i < stateList.length; i++) {
        const st = stateList[i];
        if (st.finished) continue;
        const runner = RACE_BET_RUNNERS.find((r) => r.id === st.id)!;
        const isWinner = st.id === winnerId;
        const boost = isWinner ? 1.24 + runner.weight * 0.0025 : 0.96;
        const surge = Math.random() < 0.14 ? 1.5 : Math.random() < 0.08 ? 0.65 : 1;
        const baseSpeed = 0.22 + (runner.weight / 100) * 0.12;
        const nextProg = Math.min(1, st.progress + baseSpeed * boost * surge * dt);
        st.progress = nextProg;
        if (nextProg >= 1) {
          st.finished = true;
          st.finishTime = elapsed;
        }
      }

      setRunners(stateList.map((s) => ({ ...s })));

      if (stateList.every((s) => s.finished)) {
        rafRef.current = null;
        if (!doneDispatched) {
          doneDispatched = true;
          const ordered = [...stateList].sort((a, b) => a.finishTime - b.finishTime);
          const actualWinner = ordered[0].id;
          const res = evaluateRaceBet(betPicked, actualWinner, wager);
          window.setTimeout(() => {
            setResult(res);
            setPhase('result');
            onApplyOutcome(wager, res.payout, res.won && res.payout >= wager * 3);
            if (res.won) soundEngine.playWin(res.payout >= wager * 4);
            else soundEngine.playLoss();
          }, 320);
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#1a0a06] border-2 border-orange-400/50 space-y-3">
        <p className="text-[11px] text-orange-100/85 text-center">
          {phase === 'picking' && 'Choisissez votre coureur, placez votre mise et lancez la course !'}
          {phase === 'racing' && 'Course en cours... tous les regards sont tournés vers la piste !'}
          {phase === 'result' && 'Course terminée — consultez le classement final.'}
        </p>

        {/* Pistes */}
        <div className="space-y-2">
          {RACE_BET_RUNNERS.map((runner) => {
            const st = runners.find((r) => r.id === runner.id)!;
            const isPicked = pickedId === runner.id;
            return (
              <button
                key={runner.id}
                type="button"
                disabled={phase !== 'picking'}
                onClick={() => {
                  setPickedId(runner.id);
                  soundEngine.playClick();
                }}
                className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                  isPicked
                    ? 'border-amber-300 bg-[#3a1a08] shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                    : 'border-orange-400/25 bg-[#240c06] hover:bg-[#31120a]'
                } ${phase === 'picking' ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="flex items-center gap-2 text-xs font-extrabold text-amber-100">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ background: runner.colorCss }} />
                    {runner.name}
                    {isPicked && <span className="text-[9px] bg-amber-400 text-[#24060d] px-1.5 py-0.5 rounded">VOTRE PARI</span>}
                  </span>
                  <span className="text-xs font-extrabold text-orange-300 tabular-nums">×{runner.odds}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#12060a] border border-orange-400/20 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-none"
                    style={{ width: `${st.progress * 100}%`, background: runner.colorCss }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {phase === 'picking' && (
          <button
            type="button"
            data-testid="racebet-start"
            disabled={!pickedId || !validateBet(bet, balance).valid}
            onClick={startRace}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-orange-500 text-white hover:bg-orange-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Flag className="w-4 h-4" />
            Lancer la course
          </button>
        )}
        {phase === 'racing' && (
          <div className="py-3 text-center text-sm font-extrabold text-orange-200 animate-pulse">
            🏁 La course se déroule...
          </div>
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

      <BetControls bet={bet} balance={balance} disabled={phase !== 'picking'} onChangeBet={onChangeBet} />
    </div>
  );
};
