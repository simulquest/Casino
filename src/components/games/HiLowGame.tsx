import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Coins } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { HiLowGuess, evaluateHiLowGuess, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface HiLowGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

function drawNumberCard(): number {
  return Math.floor(Math.random() * 13) + 1;
}

function formatCardRank(val: number): string {
  if (val === 1) return 'A';
  if (val === 11) return 'V';
  if (val === 12) return 'D';
  if (val === 13) return 'R';
  return String(val);
}

export const HiLowGame: React.FC<HiLowGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [phase, setPhase] = useState<'betting' | 'playing' | 'done'>('betting');
  const [currentCard, setCurrentCard] = useState<number>(7);
  const [pot, setPot] = useState<number>(0);
  const [activeWager, setActiveWager] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [message, setMessage] = useState<string | null>(null);
  const [wonRound, setWonRound] = useState<boolean>(false);

  const handleStart = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;
    soundEngine.playClick();
    setActiveWager(wager);
    setPot(wager);
    setStreak(0);
    setCurrentCard(drawNumberCard());
    setMessage('Devinez si la prochaine carte (1 à 13) est plus haute ou plus basse !');
    setWonRound(false);
    setPhase('playing');
  };

  const handleGuess = (guess: HiLowGuess) => {
    if (phase !== 'playing') return;
    const nextCard = drawNumberCard();
    const step = evaluateHiLowGuess(currentCard, nextCard, guess, pot);
    setCurrentCard(step.nextCard);
    setMessage(step.message);

    if (step.outcome === 'lose') {
      soundEngine.playLoss();
      setPot(0);
      setWonRound(false);
      setPhase('done');
      onApplyOutcome(activeWager, 0, false);
    } else if (step.outcome === 'push') {
      soundEngine.playClick();
    } else {
      soundEngine.playTick(1.15);
      setPot(step.nextPot);
      setStreak((s) => s + 1);
    }
  };

  const handleCashout = () => {
    if (phase !== 'playing' || pot <= 0) return;
    const big = pot >= activeWager * 2;
    soundEngine.playWin(big);
    setWonRound(true);
    setPhase('done');
    setMessage(`Encaissé ! Vous remportez ${pot} bonbons.`);
    onApplyOutcome(activeWager, pot, big);
  };

  const canStart = phase !== 'playing' && validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-4 rounded-2xl bg-[#160409] border-2 border-amber-400/50">
        <div className="flex items-center gap-3">
          <div className="w-16 h-22 rounded-xl bg-amber-50 border-2 border-amber-400 flex flex-col items-center justify-center shadow-lg">
            <span className="font-display text-2xl font-extrabold text-rose-700 leading-none">
              {formatCardRank(currentCard)}
            </span>
            <span className="text-[11px] font-bold text-slate-600 mt-1">({currentCard}/13)</span>
          </div>
          <div>
            <span className="block text-[11px] uppercase tracking-wider text-rose-200/75 font-semibold">
              Carte actuelle
            </span>
            <span className="text-sm font-bold text-amber-200">
              Série : {streak} palier{streak > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        <div className="text-right">
          <span className="block text-[11px] uppercase tracking-wider text-amber-200/75 font-semibold">
            Cagnotte
          </span>
          <span className="font-display text-2xl font-extrabold text-amber-300 tabular-nums">
            {phase === 'betting' ? '—' : pot}
          </span>
        </div>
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
            onClick={handleStart}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            Tirer la carte de départ ({balance <= 0 ? 0 : bet} bonbons)
          </button>
        </>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleGuess('higher')}
              className="flex items-center justify-center gap-1.5 py-3 rounded-xl font-extrabold text-sm text-[#24060d] bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
              Plus haut
            </button>
            <button
              type="button"
              onClick={() => handleGuess('lower')}
              className="flex items-center justify-center gap-1.5 py-3 rounded-xl font-extrabold text-sm text-amber-100 bg-rose-700 hover:bg-rose-600 cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
              Plus bas
            </button>
          </div>
          {streak > 0 && (
            <button
              type="button"
              onClick={handleCashout}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-sm text-[#24060d] bg-amber-400 hover:bg-amber-300 cursor-pointer"
            >
              <Coins className="w-4 h-4" />
              Encaisser {pot} bonbons
            </button>
          )}
        </div>
      )}
    </div>
  );
};
