import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { PlayingCard, PokerHandResult, evaluatePokerHand, validateBet } from '../../game/minigames';
import { BetControls } from './BetControls';

interface PokerGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

interface DeckCard extends PlayingCard {
  held: boolean;
}

const RANK_LABELS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'];
const SUITS = ['♠', '♥', '♦', '♣'] as const;

function buildShuffledDeck(): DeckCard[] {
  const deck: DeckCard[] = [];
  for (let r = 0; r < 13; r++) {
    for (const suit of SUITS) {
      const value = r === 12 ? 14 : r === 11 ? 13 : r === 10 ? 12 : r === 9 ? 11 : r + 2;
      deck.push({ rank: RANK_LABELS[r], value, suit, held: false });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function CardView({ card, dimmed }: { card: DeckCard | null; dimmed: boolean }) {
  if (!card) {
    return <div className="w-14 h-20 rounded-lg bg-[#24060d] border border-amber-400/25" />;
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div
      className={`w-14 h-20 rounded-lg flex flex-col items-center justify-center shadow-md border-2 transition-opacity ${
        isRed ? 'text-rose-600' : 'text-slate-800'
      } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
      style={{ background: '#fff5eb', borderColor: dimmed ? 'rgba(245,196,81,0.25)' : '#f5c451' }}
    >
      <span className="text-lg font-extrabold leading-none">{card.rank}</span>
      <span className="text-2xl leading-tight">{card.suit}</span>
    </div>
  );
}

export const PokerGame: React.FC<PokerGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [hand, setHand] = useState<DeckCard[]>(() => Array.from({ length: 5 }, () => null as unknown as DeckCard));
  const [stage, setStage] = useState<'deal' | 'draw' | 'done'>('deal');
  const [result, setResult] = useState<PokerHandResult | null>(null);
  const canPlay = validateBet(bet, balance).valid;

  const deal = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const deck = buildShuffledDeck();
    const next = deck.slice(0, 5);
    setHand(next);
    setResult(null);
    setStage('draw');
    soundEngine.playCardFlip();
  };

  const draw = () => {
    const deck = buildShuffledDeck();
    // Remplace les cartes non gardées en évitant les doublons exacts
    const kept = hand.filter((c) => c && c.held);
    let deckIdx = 0;
    const next = hand.map((card) => {
      if (card && card.held) return card;
      let replacement = deck[deckIdx++];
      while (kept.some((k) => k.rank === replacement.rank && k.suit === replacement.suit) && deckIdx < deck.length) {
        replacement = deck[deckIdx++];
      }
      return { ...replacement, held: false };
    });
    setHand(next);
    soundEngine.playCardFlip();

    const wager = validateBet(bet, balance).clampedBet;
    const res = evaluatePokerHand(next, wager);
    setResult(res);
    setStage('done');
    onApplyOutcome(wager, res.payout, res.payout >= wager * 2);

    if (res.payout > 0) soundEngine.playWin(res.payout >= wager * 3);
    else soundEngine.playLoss();
  };

  const toggleHold = (idx: number) => {
    if (stage !== 'draw') return;
    setHand((prev) => prev.map((c, i) => (i === idx && c ? { ...c, held: !c.held } : c)));
    soundEngine.playClick();
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#160414] border-2 border-purple-400/50 space-y-3">
        <div className="grid grid-cols-5 gap-2 justify-items-center">
          {hand.map((card, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1.5">
              <button type="button" onClick={() => toggleHold(idx)} className="cursor-pointer" aria-label={`Garder la carte ${idx + 1}`}>
                <CardView card={card} dimmed={stage === 'draw' && Boolean(card && !card.held)} />
              </button>
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded ${
                  card?.held ? 'bg-amber-400 text-[#24060d]' : 'bg-[#2a0812] text-purple-200/60'
                }`}
              >
                {card?.held ? 'GARDÉE' : 'Garder'}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          {stage !== 'draw' ? (
            <button
              type="button"
              data-testid="poker-deal"
              disabled={!canPlay}
              onClick={deal}
              className="flex-1 py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-purple-500 text-white hover:bg-purple-400 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Distribuer
            </button>
          ) : (
            <button
              type="button"
              data-testid="poker-draw"
              onClick={draw}
              className="flex-1 py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer"
            >
              Changer ({hand.filter((c) => c && !c.held).length} carte(s))
            </button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1 text-[9px] text-purple-200/70 text-center tabular-nums">
          <span>Paire V+ ×1.5</span>
          <span>2 Paires ×2</span>
          <span>Brelan ×3</span>
          <span>Flush ×6</span>
          <span>Quinte Fl. ×30</span>
        </div>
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
          {result.payout > 0
            ? `${result.label} ! Gain ×${(result.payout / Math.max(1, bet)).toFixed(2)} : +${result.payout} bonbons`
            : `${result.label}... mise perdue, retentez votre chance !`}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={stage === 'draw'} onChangeBet={onChangeBet} />
    </div>
  );
};
