import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { WHEEL_SEGMENTS, WheelSpinResult, evaluateWheelSpin, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface WheelGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const WheelGame: React.FC<WheelGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WheelSpinResult | null>(null);
  const timerRef = useRef<number | null>(null);
  const tickIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
    };
  }, []);

  const handleSpin = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || spinning) return;
    const wager = check.clampedBet;

    setSpinning(true);
    setResult(null);
    soundEngine.playClick();

    const segCount = WHEEL_SEGMENTS.length;
    const segAngle = 360 / segCount;
    const chosenIdx = Math.floor(Math.random() * segCount);

    // Top pointer is at 0 deg (12 o'clock). Segment i center is at i*segAngle + segAngle/2 clockwise.
    // To align chosenIdx center with 0 deg, rotation mod 360 should be (360 - (chosenIdx * segAngle + segAngle / 2)).
    const targetAlign = (360 - (chosenIdx * segAngle + segAngle / 2) + 360) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    const deltaAlign = (targetAlign - currentMod + 360) % 360;
    const nextDeg = rotationDeg + 360 * 4 + deltaAlign;
    setRotationDeg(nextDeg);

    let tickCount = 0;
    tickIntervalRef.current = window.setInterval(() => {
      tickCount++;
      soundEngine.playTick(1.1 - Math.min(0.45, tickCount * 0.025));
    }, 145);

    timerRef.current = window.setTimeout(() => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
      const outcome = evaluateWheelSpin(chosenIdx, wager);
      setResult(outcome);
      setSpinning(false);
      onApplyOutcome(wager, outcome.payout, outcome.segment.multiplier >= 3);
      if (outcome.won) {
        soundEngine.playWin(outcome.segment.multiplier >= 3);
      } else {
        soundEngine.playLoss();
      }
    }, 2200);
  };

  const canSpin = !spinning && validateBet(bet, balance).valid;
  const segAngle = 360 / WHEEL_SEGMENTS.length;

  return (
    <div className="space-y-4">
      <div className="relative flex flex-col items-center justify-center py-1">
        {/* Top Golden Pointer Pin */}
        <svg viewBox="0 0 28 24" className="w-7 h-6 -mb-2.5 z-10 drop-shadow" aria-hidden="true">
          <path d="M14 23L2 3H26L14 23Z" fill="#fbbf24" stroke="#24060d" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>

        {/* Crisp SVG Wheel */}
        <div
          className="w-48 h-48 sm:w-52 sm:h-52 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.65)]"
          style={{
            transform: `rotate(${rotationDeg}deg)`,
            transition: spinning ? 'transform 2.15s cubic-bezier(0.12, 0.85, 0.16, 1)' : 'none',
          }}
        >
          <svg viewBox="-110 -110 220 220" className="w-full h-full">
            <circle cx="0" cy="0" r="106" fill="#2a0812" stroke="#f5c451" strokeWidth="6" />
            {WHEEL_SEGMENTS.map((seg, idx) => {
              const startRad = ((idx * segAngle - 90) * Math.PI) / 180;
              const endRad = (((idx + 1) * segAngle - 90) * Math.PI) / 180;
              const x1 = Math.cos(startRad) * 100;
              const y1 = Math.sin(startRad) * 100;
              const x2 = Math.cos(endRad) * 100;
              const y2 = Math.sin(endRad) * 100;
              const midDeg = idx * segAngle + segAngle / 2;

              return (
                <g key={seg.id}>
                  <path
                    d={`M 0 0 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                    fill={seg.color}
                    stroke="#f5c451"
                    strokeWidth="2"
                  />
                  <text
                    x="0"
                    y="-66"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={seg.textColor}
                    fontSize="13"
                    fontWeight="800"
                    transform={`rotate(${midDeg})`}
                  >
                    {seg.label}
                  </text>
                </g>
              );
            })}
            <circle cx="0" cy="0" r="18" fill="#fbbf24" stroke="#24060d" strokeWidth="3" />
          </svg>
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

      <BetControls bet={bet} balance={balance} disabled={spinning} onChangeBet={onChangeBet} />

      <button
        type="button"
        disabled={!canSpin}
        onClick={handleSpin}
        className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
      >
        {spinning ? 'La roue tourne…' : `Tourner la roue (${balance <= 0 ? 0 : bet} bonbons)`}
      </button>
    </div>
  );
};
