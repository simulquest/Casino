import React, { useState } from 'react';
import { Bomb, Candy, Coins } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { computeMinesPayout, createMinesBoard, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface MinesGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const MinesGame: React.FC<MinesGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<'betting' | 'playing' | 'done'>('betting');
  const [bombs, setBombs] = useState<boolean[]>(() => Array(9).fill(false));
  const [revealed, setRevealed] = useState<boolean[]>(() => Array(9).fill(false));
  const [activeWager, setActiveWager] = useState<number>(0);
  const [safeCount, setSafeCount] = useState<number>(0);
  const [message, setMessage] = useState<string | null>(null);
  const [wonRound, setWonRound] = useState<boolean>(false);

  const startRound = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    soundEngine.playClick();
    setBombs(createMinesBoard(2));
    setRevealed(Array(9).fill(false));
    setActiveWager(check.clampedBet);
    setSafeCount(0);
    setWonRound(false);
    setMessage('Trouvez les pralines sucrées et évitez les 2 bombes acides !');
    setPhase('playing');
  };

  const revealCell = (idx: number) => {
    if (phase !== 'playing' || revealed[idx]) return;
    const nextRev = [...revealed];
    nextRev[idx] = true;
    setRevealed(nextRev);

    if (bombs[idx]) {
      soundEngine.playLoss();
      setRevealed(Array(9).fill(true));
      setWonRound(false);
      setPhase('done');
      setMessage('Boum ! Une bombe acide a tout soufflé… Mise perdue.');
      onApplyOutcome(activeWager, 0, false);
      return;
    }

    const nextSafe = safeCount + 1;
    setSafeCount(nextSafe);
    const { multiplier, payout } = computeMinesPayout(activeWager, nextSafe);
    if (nextSafe >= 7) {
      soundEngine.playWin(true);
      setRevealed(Array(9).fill(true));
      setWonRound(true);
      setPhase('done');
      setMessage(`Grille nettoyée (×${multiplier}) ! +${payout} bonbons !`);
      onApplyOutcome(activeWager, payout, true);
    } else {
      soundEngine.playTick(1 + nextSafe * 0.08);
      setMessage(`Praline sûre ! Palier actuel : ×${multiplier} (${payout} bonbons)`);
    }
  };

  const handleCashout = () => {
    if (phase !== 'playing' || safeCount <= 0) return;
    const { multiplier, payout } = computeMinesPayout(activeWager, safeCount);
    const big = multiplier >= 2.3;
    soundEngine.playWin(big);
    setRevealed(Array(9).fill(true));
    setWonRound(true);
    setPhase('done');
    setMessage(`Encaissé à ×${multiplier} ! Vous remportez ${payout} bonbons.`);
    onApplyOutcome(activeWager, payout, big);
  };

  const canStart = phase !== 'playing' && validateBet(bet, balance).valid;
  const currentInfo = computeMinesPayout(activeWager || bet, safeCount);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl bg-[#160409] border-2 border-rose-400/45">
        {Array.from({ length: 9 }).map((_, idx) => {
          const isOpen = revealed[idx];
          const isBomb = bombs[idx];
          return (
            <button
              key={idx}
              type="button"
              disabled={phase !== 'playing' || isOpen}
              onClick={() => revealCell(idx)}
              className={`h-16 rounded-xl border-2 flex items-center justify-center transition-transform active:scale-95 cursor-pointer disabled:cursor-default ${
                !isOpen
                  ? 'bg-[#360b19] border-amber-400/35 hover:border-amber-300 hover:bg-[#4c1024]'
                  : isBomb
                  ? 'bg-rose-950 border-rose-400 text-rose-300'
                  : 'bg-emerald-950/85 border-emerald-400 text-emerald-300'
              }`}
            >
              {!isOpen ? (
                <span className="text-amber-300/70 font-extrabold text-sm">?</span>
              ) : isBomb ? (
                <Bomb className="w-6 h-6" />
              ) : (
                <Candy className="w-6 h-6" />
              )}
            </button>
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

      {phase !== 'playing' ? (
        <>
          <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
          <button
            type="button"
            disabled={!canStart}
            onClick={startRound}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            Lancer la grille ({balance <= 0 ? 0 : bet} bonbons)
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={safeCount <= 0}
          onClick={handleCashout}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-emerald-400 hover:bg-emerald-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <Coins className="w-4 h-4" />
          {safeCount > 0
            ? `Encaisser ${currentInfo.payout} bonbons (×${currentInfo.multiplier})`
            : 'Révélez au moins 1 case'}
        </button>
      )}
    </div>
  );
};
