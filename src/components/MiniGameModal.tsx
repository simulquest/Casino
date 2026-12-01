import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { BoothConfig, INITIAL_CANDIES, RESCUE_CANDIES } from '../game/config';
import { CandyCoinIcon } from './CandyIcons';
import { BlackjackGame } from './games/BlackjackGame';
import { ChestGame } from './games/ChestGame';
import { CoinFlipGame } from './games/CoinFlipGame';
import { CrashGame } from './games/CrashGame';
import { CupsGame } from './games/CupsGame';
import { DiceGame } from './games/DiceGame';
import { HiLowGame } from './games/HiLowGame';
import { KenoGame } from './games/KenoGame';
import { MemoryGame } from './games/MemoryGame';
import { MinesGame } from './games/MinesGame';
import { PlinkoGame } from './games/PlinkoGame';
import { RouletteGame } from './games/RouletteGame';
import { RpsGame } from './games/RpsGame';
import { ScratchGame } from './games/ScratchGame';
import { SlotMachineGame } from './games/SlotMachineGame';
import { TowerGame } from './games/TowerGame';
import { WarGame } from './games/WarGame';
import { ArcadeReflexGame } from './games/ArcadeReflexGame';
import { PokerGame } from './games/PokerGame';
import { RaceBetGame } from './games/RaceBetGame';
import { WheelGame } from './games/WheelGame';
import { BaccaratGame } from './games/BaccaratGame';
import { ClawGame } from './games/ClawGame';
import { CrapsGame } from './games/CrapsGame';

interface MiniGameModalProps {
  booth: BoothConfig;
  balance: number;
  confettiBurstKey: number;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
  onRescueCandies: () => void;
  onResetCandies: () => void;
  onClose: () => void;
}

const CONFETTI_COLORS = ['#fbbf24', '#fb7185', '#34d399', '#c084fc', '#f472b6', '#fde047'];

export const MiniGameModal: React.FC<MiniGameModalProps> = ({
  booth,
  balance,
  confettiBurstKey,
  onApplyOutcome,
  onRescueCandies,
  onResetCandies,
  onClose,
}) => {
  const [bet, setBet] = useState<number>(() => Math.min(10, Math.max(1, balance)));

  // Keep bet clamped to live balance whenever balance updates
  useEffect(() => {
    if (balance > 0) {
      setBet((prev) => Math.max(1, Math.min(balance, prev)));
    }
  }, [balance]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="minigame-title"
        data-testid="minigame-modal"
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-4 sm:p-6"
        style={{
          background: 'rgba(26, 6, 12, 0.97)',
          border: '2px solid rgba(245, 196, 81, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Confetti Particles on Win */}
        {confettiBurstKey > 0 && (
          <div key={confettiBurstKey} className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            {Array.from({ length: 18 }).map((_, i) => (
              <span
                key={i}
                className="animate-confetti absolute top-2 w-2.5 h-2.5 rounded-sm"
                style={{
                  left: `${6 + ((i * 19) % 88)}%`,
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animationDelay: `${(i % 5) * 60}ms`,
                }}
              />
            ))}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.18em] text-amber-300/80 font-bold">
              {booth.subtitle}
            </span>
            <h2 id="minigame-title" className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 leading-tight">
              {booth.name}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-rose-100/85 mb-3">{booth.shortDesc}</p>

        {/* Live Candy Balance Bar inside Modal */}
        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#380b18] border border-amber-400/30 mb-4">
          <span className="text-xs uppercase tracking-wider text-amber-200/80 font-semibold">Votre solde</span>
          <div className="flex items-center gap-1.5">
            <CandyCoinIcon className="w-5 h-5" />
            <span data-testid="modal-balance" className="font-extrabold text-lg tabular-nums text-amber-300">
              {balance}
            </span>
          </div>
        </div>

        {/* Zero-Candy Rescue Banner */}
        {balance <= 0 && (
          <div
            data-testid="zero-candy-rescue"
            className="mb-4 p-3.5 rounded-xl bg-[#3d0c1c] border border-amber-300/60 text-center space-y-2.5"
          >
            <p className="text-sm font-bold text-amber-200">
              Vous n’avez plus de bonbons ! La maison vous offre un coup de pouce.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                onClick={onRescueCandies}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Bonus de secours (+{RESCUE_CANDIES})
              </button>
              <button
                type="button"
                onClick={onResetCandies}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-[#24060d] text-amber-200 border border-amber-400/40 hover:bg-[#360915] cursor-pointer"
              >
                Reset ({INITIAL_CANDIES} bonbons)
              </button>
            </div>
          </div>
        )}

        {/* Active Mini-Game */}
        {booth.id === 'slots' && (
          <SlotMachineGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'wheel' && (
          <WheelGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'dice' && (
          <DiceGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'memory' && (
          <MemoryGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'blackjack' && (
          <BlackjackGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'roulette' && (
          <RouletteGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'chest' && (
          <ChestGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'hilow' && (
          <HiLowGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'scratch' && (
          <ScratchGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'cups' && (
          <CupsGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'keno' && (
          <KenoGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'coinflip' && (
          <CoinFlipGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'plinko' && (
          <PlinkoGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'mines' && (
          <MinesGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'crash' && (
          <CrashGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'rps' && (
          <RpsGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'tower' && (
          <TowerGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'war' && (
          <WarGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'arcade' && (
          <ArcadeReflexGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'poker' && (
          <PokerGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'baccarat' && (
          <BaccaratGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'claw' && (
          <ClawGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'craps' && (
          <CrapsGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}
        {booth.id === 'racebet' && (
          <RaceBetGame balance={balance} bet={bet} onChangeBet={setBet} onApplyOutcome={onApplyOutcome} />
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider text-rose-200/85 hover:text-amber-100 hover:bg-white/5 cursor-pointer"
        >
          Fermer [Échap]
        </button>
      </div>
    </div>
  );
};
