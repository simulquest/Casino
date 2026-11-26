import React, { useState } from 'react';
import { Coins, DoorOpen } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import {
  TOWER_MULTIPLIERS,
  createTowerFloors,
  evaluateTowerStep,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface TowerGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const TowerGame: React.FC<TowerGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<'betting' | 'climbing' | 'done'>('betting');
  const [traps, setTraps] = useState<number[]>(() => [0, 1, 2, 0]);
  const [currentFloor, setCurrentFloor] = useState<number>(0);
  const [pickedDoors, setPickedDoors] = useState<Array<number | null>>([null, null, null, null]);
  const [activeWager, setActiveWager] = useState<number>(0);
  const [pot, setPot] = useState<number>(0);
  const [message, setMessage] = useState<string | null>(null);
  const [wonRound, setWonRound] = useState<boolean>(false);

  const startClimb = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    soundEngine.playClick();
    setTraps(createTowerFloors());
    setCurrentFloor(0);
    setPickedDoors([null, null, null, null]);
    setActiveWager(check.clampedBet);
    setPot(0);
    setWonRound(false);
    setMessage('Choisissez une porte dorée à l’étage 1 pour commencer l’ascension !');
    setPhase('climbing');
  };

  const pickDoor = (floorIdx: number, doorIdx: number) => {
    if (phase !== 'climbing' || floorIdx !== currentFloor) return;
    const nextPicked = [...pickedDoors];
    nextPicked[floorIdx] = doorIdx;
    setPickedDoors(nextPicked);

    const step = evaluateTowerStep(traps, floorIdx, doorIdx, activeWager);
    if (!step.safe) {
      soundEngine.playLoss();
      setPot(0);
      setWonRound(false);
      setPhase('done');
      setMessage(`Porte piégée à l’étage ${floorIdx + 1} ! Chute de la tour.`);
      onApplyOutcome(activeWager, 0, false);
      return;
    }

    setPot(step.payout);
    if (step.completed) {
      soundEngine.playWin(true);
      setWonRound(true);
      setPhase('done');
      setMessage(`Sommet de la Tour atteint (×${step.multiplier}) ! +${step.payout} bonbons !`);
      onApplyOutcome(activeWager, step.payout, true);
    } else {
      soundEngine.playTick(1.05 + floorIdx * 0.12);
      setCurrentFloor(floorIdx + 1);
      setMessage(`Étage ${floorIdx + 1} franchi (×${step.multiplier}) ! Encaissez ${step.payout} ou grimpez.`);
    }
  };

  const handleCashout = () => {
    if (phase !== 'climbing' || pot <= 0) return;
    const big = pot >= activeWager * 2.5;
    soundEngine.playWin(big);
    setWonRound(true);
    setPhase('done');
    setMessage(`Ascension sécurisée ! Vous encaissez ${pot} bonbons.`);
    onApplyOutcome(activeWager, pot, big);
  };

  const canStart = phase !== 'climbing' && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-2xl bg-[#160409] border-2 border-amber-400/50 space-y-2">
        {[3, 2, 1, 0].map((floorIdx) => {
          const isCurrent = phase === 'climbing' && floorIdx === currentFloor;
          const mult = TOWER_MULTIPLIERS[floorIdx];
          const picked = pickedDoors[floorIdx];
          const trap = traps[floorIdx];
          const showFloorTrap = phase === 'done' || picked !== null;

          return (
            <div key={floorIdx} className="flex items-center gap-2">
              <span
                className={`w-12 text-center text-[11px] font-extrabold px-1.5 py-1 rounded ${
                  isCurrent ? 'bg-amber-400 text-[#24060d]' : 'bg-[#2a0812] text-amber-200/85'
                }`}
              >
                ×{mult}
              </span>
              <div className="grid grid-cols-3 gap-2 flex-1">
                {[0, 1, 2].map((doorIdx) => {
                  const isPicked = picked === doorIdx;
                  const isTrap = trap === doorIdx;
                  return (
                    <button
                      key={doorIdx}
                      type="button"
                      disabled={!isCurrent}
                      onClick={() => pickDoor(floorIdx, doorIdx)}
                      className={`py-2 rounded-lg border flex items-center justify-center gap-1 text-xs font-bold cursor-pointer disabled:cursor-default ${
                        showFloorTrap && isTrap && (isPicked || phase === 'done')
                          ? 'bg-rose-950 border-rose-400 text-rose-300'
                          : isPicked
                          ? 'bg-emerald-950 border-emerald-400 text-emerald-300'
                          : isCurrent
                          ? 'bg-[#3b0c1c] border-amber-400/60 text-amber-200 hover:bg-[#521228]'
                          : 'bg-[#22060f] border-amber-400/20 text-amber-200/45'
                      }`}
                    >
                      <DoorOpen className="w-3.5 h-3.5" />
                      <span>#{doorIdx + 1}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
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

      {phase !== 'climbing' ? (
        <>
          <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
          <button
            type="button"
            disabled={!canStart}
            onClick={startClimb}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            Grimper la Tour ({balance <= 0 ? 0 : bet} bonbons)
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={pot <= 0}
          onClick={handleCashout}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <Coins className="w-4 h-4" />
          {pot > 0 ? `Encaisser ${pot} bonbons` : 'Franchissez l’étage 1'}
        </button>
      )}
    </div>
  );
};
