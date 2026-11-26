import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  SLOT_SYMBOLS,
  SlotResult,
  SlotSymbolId,
  evaluateSlotSpin,
  pickWeightedSlotSymbol,
  validateBet,
} from '../../game/minigames';
import { SlotSymbolSvg } from '../CandyIcons';
import { BetControls } from './BetControls';

interface SlotMachineGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const SlotMachineGame: React.FC<SlotMachineGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [reels, setReels] = useState<[SlotSymbolId, SlotSymbolId, SlotSymbolId]>(['crown', 'lollipop', 'candy']);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SlotResult | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => clearTimeout(id));
      clearInterval(timersRef.current[0]);
    };
  }, []);

  const handleSpin = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || spinning) return;
    const wager = check.clampedBet;

    setSpinning(true);
    setResult(null);
    soundEngine.playClick();

    const finalReels: [SlotSymbolId, SlotSymbolId, SlotSymbolId] = [
      pickWeightedSlotSymbol().id,
      pickWeightedSlotSymbol().id,
      pickWeightedSlotSymbol().id,
    ];

    let ticks = 0;
    const intervalId = window.setInterval(() => {
      ticks++;
      soundEngine.playTick(0.95 + (ticks % 3) * 0.08);
      setReels((prev) => [
        ticks < 6 ? SLOT_SYMBOLS[(ticks + 1) % SLOT_SYMBOLS.length].id : finalReels[0],
        ticks < 10 ? SLOT_SYMBOLS[(ticks + 3) % SLOT_SYMBOLS.length].id : finalReels[1],
        ticks < 14 ? SLOT_SYMBOLS[(ticks + 5) % SLOT_SYMBOLS.length].id : finalReels[2],
      ]);

      if (ticks >= 14) {
        clearInterval(intervalId);
        setReels(finalReels);
        const outcome = evaluateSlotSpin(finalReels, wager);
        setResult(outcome);
        setSpinning(false);
        onApplyOutcome(wager, outcome.payout, outcome.tier === 'jackpot' || outcome.tier === 'triple');
        if (outcome.payout > 0) {
          soundEngine.playWin(outcome.tier === 'jackpot' || outcome.tier === 'triple');
        } else {
          soundEngine.playLoss();
        }
      }
    }, 75);
    timersRef.current = [intervalId];
  };

  const canSpin = !spinning && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      {/* 3 Reels Display */}
      <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#160409] border-2 border-amber-400/50 shadow-inner">
        {reels.map((symId, idx) => {
          const meta = SLOT_SYMBOLS.find((s) => s.id === symId)!;
          return (
            <div
              key={idx}
              className="flex flex-col items-center justify-center py-3.5 px-2 rounded-xl bg-[#2a0812] border border-amber-300/30"
            >
              <SlotSymbolSvg id={symId} className="w-11 h-11 sm:w-12 sm:h-12" />
              <span className="text-[11px] font-semibold text-amber-100/85 mt-1">{meta.label}</span>
            </div>
          );
        })}
      </div>

      {/* Compact Payout Guide */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-rose-200/85">
        <span>3 × Couronne = <strong className="text-amber-300">×10</strong></span>
        <span>·</span>
        <span>3 × Identiques = <strong className="text-amber-300">×3 à ×6</strong></span>
        <span>·</span>
        <span>Paire = <strong className="text-amber-300">×1.5</strong></span>
      </div>

      {result && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            result.payout > 0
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
        {spinning ? 'Les rouleaux tournent…' : `Lancer (${balance <= 0 ? 0 : bet} bonbons)`}
      </button>
    </div>
  );
};
