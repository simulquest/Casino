import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  PLINKO_BUCKETS,
  PlinkoDropResult,
  evaluatePlinkoDrop,
  simulatePlinkoDrop,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface PlinkoGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const PlinkoGame: React.FC<PlinkoGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [laneBias, setLaneBias] = useState<number>(0);
  const [dropping, setDropping] = useState(false);
  const [ballStep, setBallStep] = useState<number | null>(null);
  const [activePath, setActivePath] = useState<number[]>([]);
  const [result, setResult] = useState<PlinkoDropResult | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleDrop = () => {
    if (dropping) return;
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;

    setResult(null);
    setDropping(true);
    const { path, bucketIndex } = simulatePlinkoDrop(laneBias);
    setActivePath(path);
    setBallStep(0);

    let step = 0;
    timerRef.current = window.setInterval(() => {
      step += 1;
      if (step < path.length) {
        soundEngine.playTick(0.95 + step * 0.05);
        setBallStep(step);
      } else {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = null;
        setDropping(false);
        const res = evaluatePlinkoDrop(path, bucketIndex, wager);
        setResult(res);
        onApplyOutcome(wager, res.payout, res.multiplier >= 3);
        if (res.won) {
          soundEngine.playWin(res.multiplier >= 3);
        } else {
          soundEngine.playLoss();
        }
      }
    }, 85);
  };

  const canDrop = !dropping && validateBet(bet, balance).valid;
  const ballOffset = ballStep !== null && activePath[ballStep] !== undefined ? activePath[ballStep] : laneBias;

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-[#160409] border-2 border-sky-400/45 space-y-2.5">
        <div className="flex items-center justify-center gap-2">
          {[
            { label: 'Gauche', val: -1 },
            { label: 'Centre', val: 0 },
            { label: 'Droite', val: 1 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              disabled={dropping}
              onClick={() => setLaneBias(opt.val)}
              className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer disabled:opacity-50 ${
                laneBias === opt.val
                  ? 'bg-sky-400 text-[#120408] border-sky-200'
                  : 'bg-[#2a0812] text-sky-200 border-sky-400/30 hover:bg-[#3d0e1d]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* SVG Pegboard */}
        <svg viewBox="0 0 260 156" className="w-full h-36 rounded-xl bg-[#0e0412] border border-amber-400/20">
          {Array.from({ length: 7 }).map((_, row) =>
            Array.from({ length: row + 3 }).map((__, col) => {
              const cx = 130 + (col - (row + 2) / 2) * 24;
              const cy = 26 + row * 16;
              return <circle key={`${row}-${col}`} cx={cx} cy={cy} r={2.4} fill="#fde68a" opacity={0.8} />;
            }),
          )}
          <circle
            cx={130 + ballOffset * 25}
            cy={ballStep !== null ? 14 + ballStep * 15 : 12}
            r={6.5}
            fill="#38bdf8"
            stroke="#fef08a"
            strokeWidth={2}
          />
        </svg>

        {/* Multiplier Buckets */}
        <div className="grid grid-cols-9 gap-1">
          {PLINKO_BUCKETS.map((mult, idx) => {
            const isHit = result?.bucketIndex === idx;
            return (
              <div
                key={idx}
                className={`py-1.5 rounded-md text-center text-[10px] font-extrabold border ${
                  isHit
                    ? 'bg-amber-400 text-[#24060d] border-white scale-105'
                    : mult >= 3
                    ? 'bg-amber-950/80 text-amber-300 border-amber-400/40'
                    : mult >= 1
                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-400/30'
                    : 'bg-rose-950/70 text-rose-300 border-rose-400/25'
                }`}
              >
                ×{mult}
              </div>
            );
          })}
        </div>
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

      <BetControls bet={bet} balance={balance} disabled={dropping} onChangeBet={onChangeBet} />

      <button
        type="button"
        disabled={!canDrop}
        onClick={handleDrop}
        className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
      >
        {dropping ? 'Chute en cours…' : `Lâcher la bille (${balance <= 0 ? 0 : bet} bonbons)`}
      </button>
    </div>
  );
};
