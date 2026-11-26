import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  MEMORY_CANDIES,
  MEMORY_MAX_MISTAKES,
  MEMORY_WIN_MULTIPLIER,
  MemoryCard,
  createMemoryDeck,
  evaluateMemoryWinPayout,
  validateBet,
} from '../../game/minigames';
import { MemoryCandySvg } from '../CandyIcons';
import { BetControls } from './BetControls';

interface MemoryGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

export const MemoryGame: React.FC<MemoryGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [phase, setPhase] = useState<'betting' | 'playing' | 'finished'>('betting');
  const [deck, setDeck] = useState<MemoryCard[]>(() => createMemoryDeck());
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [activeWager, setActiveWager] = useState(0);
  const [locked, setLocked] = useState(false);
  const [outcomeMsg, setOutcomeMsg] = useState<{ won: boolean; text: string } | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  const startRound = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    soundEngine.playClick();
    setActiveWager(check.clampedBet);
    setDeck(createMemoryDeck());
    setFlippedIndices([]);
    setMistakes(0);
    setLocked(false);
    setOutcomeMsg(null);
    setPhase('playing');
  };

  const handleCardClick = (index: number) => {
    if (phase !== 'playing' || locked) return;
    const card = deck[index];
    if (card.matched || flippedIndices.includes(index)) return;

    soundEngine.playCardFlip();
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      const [i1, i2] = nextFlipped;
      const c1 = deck[i1];
      const c2 = deck[i2];

      if (c1.candyId === c2.candyId) {
        const nextDeck = deck.map((c, idx) => (idx === i1 || idx === i2 ? { ...c, matched: true } : c));
        setDeck(nextDeck);
        setFlippedIndices([]);
        setLocked(false);

        const allMatched = nextDeck.every((c) => c.matched);
        if (allMatched) {
          const payout = evaluateMemoryWinPayout(activeWager, true);
          setPhase('finished');
          setOutcomeMsg({ won: true, text: `Toutes les paires trouvées ! Gain : +${payout} bonbons` });
          onApplyOutcome(activeWager, payout, true);
          soundEngine.playWin(true);
        }
      } else {
        const nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
        timeoutRef.current = window.setTimeout(() => {
          setFlippedIndices([]);
          setLocked(false);
          if (nextMistakes >= MEMORY_MAX_MISTAKES) {
            setPhase('finished');
            setOutcomeMsg({ won: false, text: 'Trop d’erreurs ! La maison garde la mise.' });
            onApplyOutcome(activeWager, 0, false);
            soundEngine.playLoss();
          }
        }, 620);
      }
    }
  };

  const canStart = validateBet(bet, balance).valid;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-rose-200/85">
          Objectif : <strong>4 paires</strong> (Gain <strong className="text-amber-300">×{MEMORY_WIN_MULTIPLIER}</strong>)
        </span>
        <span className="font-bold tabular-nums text-amber-200">
          Erreurs : {mistakes}/{MEMORY_MAX_MISTAKES}
        </span>
      </div>

      {/* 4x2 Card Grid */}
      <div className="grid grid-cols-4 gap-2 p-2.5 rounded-2xl bg-[#160409] border border-amber-400/35">
        {deck.map((card, idx) => {
          const revealed = phase === 'betting' ? false : card.matched || flippedIndices.includes(idx);
          const meta = MEMORY_CANDIES.find((m) => m.id === card.candyId)!;
          return (
            <button
              key={card.uid}
              type="button"
              disabled={phase !== 'playing' || revealed || locked}
              aria-label={revealed ? meta.label : `Carte ${idx + 1}`}
              onClick={() => handleCardClick(idx)}
              className="aspect-[3/4] rounded-xl flex flex-col items-center justify-center border-2 transition-transform active:scale-95 cursor-pointer disabled:cursor-default"
              style={{
                background: revealed ? meta.bg : '#3f0c1d',
                borderColor: card.matched ? '#34d399' : revealed ? meta.accent : 'rgba(245, 196, 81, 0.45)',
              }}
            >
              {revealed ? (
                <>
                  <MemoryCandySvg id={card.candyId} className="w-8 h-8 sm:w-9 sm:h-9" />
                  <span className="text-[10px] font-bold text-amber-100 mt-1">{meta.label}</span>
                </>
              ) : (
                <span className="font-display text-xl font-bold text-amber-300/80">?</span>
              )}
            </button>
          );
        })}
      </div>

      {outcomeMsg && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            outcomeMsg.won
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {outcomeMsg.text}
        </div>
      )}

      {phase !== 'playing' && (
        <>
          <BetControls bet={bet} balance={balance} onChangeBet={onChangeBet} />
          <button
            type="button"
            disabled={!canStart}
            onClick={startRound}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            {phase === 'finished'
              ? `Rejouer (${balance <= 0 ? 0 : bet} bonbons)`
              : `Commencer la partie (${balance <= 0 ? 0 : bet} bonbons)`}
          </button>
        </>
      )}
    </div>
  );
};
