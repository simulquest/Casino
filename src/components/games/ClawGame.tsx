import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { CLAW_CAPSULES, ClawGrabResult, evaluateClawGrab, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface ClawGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const ClawGame: React.FC<ClawGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [phase, setPhase] = useState<'ready' | 'aiming' | 'dropping' | 'result'>('ready');
  const [clawX, setClawX] = useState(0); // -0.9..0.9
  const [result, setResult] = useState<ClawGrabResult | null>(null);
  const rafRef = useRef<number | null>(null);
  const posRef = useRef(0);
  const wagerRef = useRef(bet);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const startAiming = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    wagerRef.current = check.clampedBet;
    setResult(null);
    setPhase('aiming');
    soundEngine.playClick();

    const t0 = performance.now();
    const animate = (now: number) => {
      const elapsed = (now - t0) / 1000;
      const x = Math.sin(elapsed * 2.55) * 0.88;
      posRef.current = x;
      setClawX(x);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
  };

  const dropClaw = () => {
    if (phase !== 'aiming') return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setPhase('dropping');
    soundEngine.playDash();

    const lockedX = posRef.current;
    const wager = wagerRef.current;

    window.setTimeout(() => {
      const res = evaluateClawGrab(lockedX, wager);
      setResult(res);
      setPhase('result');
      onApplyOutcome(wager, res.payout, res.won && res.payout >= wager * 2.5);
      if (res.won) soundEngine.playWin(res.payout >= wager * 4);
      else soundEngine.playLoss();
    }, 460);
  };

  const leftPct = ((clawX + 1) / 2) * 100;

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#130824] border-2 border-emerald-400/50 space-y-4">
        {/* Vitrine de la Grue */}
        <div className="relative h-40 rounded-xl bg-[#090414] border border-emerald-400/35 overflow-hidden px-3 py-2">
          {/* Rail & Pince */}
          <div className="absolute top-2 left-3 right-3 h-1 rounded-full bg-emerald-400/35" />
          <div
            className="absolute top-2 -translate-x-1/2 flex flex-col items-center transition-all"
            style={{
              left: `${leftPct}%`,
              transitionDuration: phase === 'dropping' ? '400ms' : '0ms',
            }}
          >
            <div className="w-2.5 h-3 rounded bg-amber-400" />
            <div
              className="w-0.5 bg-amber-300 transition-all"
              style={{
                height: phase === 'dropping' || phase === 'result' ? '74px' : '22px',
                transitionDuration: '380ms',
              }}
            />
            <div className="w-6 h-4 border-2 border-b-0 border-amber-300 rounded-t-lg" />
          </div>

          {/* Capsules en vitrine */}
          <div className="absolute bottom-3 left-2 right-2 h-14">
            {CLAW_CAPSULES.map((c) => {
              const cx = ((c.center + 1) / 2) * 100;
              return (
                <div
                  key={c.id}
                  className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${cx}%` }}
                >
                  <div
                    className="w-9 h-9 rounded-full border-2 border-white/60 flex items-center justify-center text-[10px] font-extrabold text-[#120416] shadow-md"
                    style={{ background: c.colorCss }}
                  >
                    ×{c.multiplier}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {phase === 'ready' || phase === 'result' ? (
          <button
            type="button"
            data-testid="claw-start"
            disabled={!validateBet(bet, balance).valid}
            onClick={startAiming}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-emerald-400 text-[#052e16] hover:bg-emerald-300 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {phase === 'result' ? 'Rejouer la Pince Dorée' : 'Démarrer la Grue'}
          </button>
        ) : (
          <button
            type="button"
            data-testid="claw-drop"
            disabled={phase !== 'aiming'}
            onClick={dropClaw}
            className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer disabled:opacity-60"
          >
            {phase === 'dropping' ? 'Descente de la pince…' : 'Lâcher la Pince !'}
          </button>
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

      <BetControls
        bet={bet}
        balance={balance}
        disabled={phase === 'aiming' || phase === 'dropping'}
        onChangeBet={onChangeBet}
      />
    </div>
  );
};
