import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  BlackjackOutcome,
  PlayingCard,
  computeBlackjackTotal,
  drawPlayingCard,
  evaluateBlackjackOutcome,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface BlackjackGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

const CardPill: React.FC<{ card: PlayingCard; hidden?: boolean }> = ({ card, hidden }) => {
  if (hidden) {
    return (
      <div className="w-12 h-16 rounded-xl bg-gradient-to-br from-rose-900 to-[#24060d] border-2 border-amber-400/60 flex items-center justify-center shadow">
        <span className="text-amber-300 font-display font-bold text-lg">★</span>
      </div>
    );
  }
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div className="w-12 h-16 rounded-xl bg-amber-50 border-2 border-amber-400 flex flex-col items-center justify-center shadow">
      <span className={`font-extrabold text-base leading-none ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        {card.rank}
      </span>
      <span className={`text-sm leading-none mt-0.5 ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        {card.suit}
      </span>
    </div>
  );
};

export const BlackjackGame: React.FC<BlackjackGameProps> = ({
  balance,
  bet,
  onChangeBet,
  onApplyOutcome,
}) => {
  const [playerHand, setPlayerHand] = useState<PlayingCard[]>([]);
  const [dealerHand, setDealerHand] = useState<PlayingCard[]>([]);
  const [activeWager, setActiveWager] = useState<number>(0);
  const [phase, setPhase] = useState<'betting' | 'playing' | 'done'>('betting');
  const [outcome, setOutcome] = useState<BlackjackOutcome | null>(null);

  const finishRound = (finalPlayer: PlayingCard[], initialDealer: PlayingCard[], wager: number) => {
    const pTotal = computeBlackjackTotal(finalPlayer);
    const dealerCards = [...initialDealer];
    if (pTotal <= 21) {
      while (computeBlackjackTotal(dealerCards) < 17) {
        dealerCards.push(drawPlayingCard());
      }
    }
    setDealerHand(dealerCards);
    const result = evaluateBlackjackOutcome(finalPlayer, dealerCards, wager);
    setOutcome(result);
    setPhase('done');
    onApplyOutcome(wager, result.payout, result.status === 'blackjack');
    if (result.status === 'blackjack' || result.status === 'win') {
      soundEngine.playWin(result.status === 'blackjack');
    } else if (result.status === 'push') {
      soundEngine.playClick();
    } else {
      soundEngine.playLoss();
    }
  };

  const handleDeal = () => {
    const check = validateBet(bet, balance);
    if (!check.valid) return;
    const wager = check.clampedBet;
    soundEngine.playClick();

    const pCards = [drawPlayingCard(), drawPlayingCard()];
    const dCards = [drawPlayingCard(), drawPlayingCard()];
    setPlayerHand(pCards);
    setDealerHand(dCards);
    setActiveWager(wager);
    setOutcome(null);

    if (computeBlackjackTotal(pCards) === 21) {
      finishRound(pCards, dCards, wager);
    } else {
      setPhase('playing');
    }
  };

  const handleHit = () => {
    if (phase !== 'playing') return;
    soundEngine.playTick(1.1);
    const nextPlayer = [...playerHand, drawPlayingCard()];
    setPlayerHand(nextPlayer);
    if (computeBlackjackTotal(nextPlayer) >= 21) {
      finishRound(nextPlayer, dealerHand, activeWager);
    }
  };

  const handleStand = () => {
    if (phase !== 'playing') return;
    soundEngine.playClick();
    finishRound(playerHand, dealerHand, activeWager);
  };

  const handleDouble = () => {
    if (phase !== 'playing' || balance < activeWager * 2) return;
    soundEngine.playTick(1.25);
    const nextWager = activeWager * 2;
    setActiveWager(nextWager);
    const nextPlayer = [...playerHand, drawPlayingCard()];
    setPlayerHand(nextPlayer);
    finishRound(nextPlayer, dealerHand, nextWager);
  };

  const playerTotal = computeBlackjackTotal(playerHand);
  const dealerTotal = phase === 'done' ? computeBlackjackTotal(dealerHand) : dealerHand[0]?.value ?? 0;
  const canDeal = phase !== 'playing' && validateBet(bet, balance).valid;
  const canDouble = phase === 'playing' && playerHand.length === 2 && balance >= activeWager * 2;

  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-2xl bg-[#160409] border-2 border-amber-400/50 space-y-3">
        {/* Dealer */}
        <div>
          <div className="flex items-center justify-between text-xs text-rose-200/80 mb-1.5">
            <span className="font-bold uppercase tracking-wider">Croupier</span>
            <span className="font-extrabold text-amber-300 tabular-nums">
              {dealerHand.length > 0 ? (phase === 'done' ? dealerTotal : `${dealerTotal} + ?`) : '—'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 min-h-[4rem]">
            {dealerHand.length === 0 ? (
              <span className="text-xs text-rose-300/60 self-center">En attente de distribution…</span>
            ) : (
              dealerHand.map((card, i) => (
                <CardPill key={`d-${i}`} card={card} hidden={phase === 'playing' && i === 1} />
              ))
            )}
          </div>
        </div>

        <div className="border-t border-amber-400/20" />

        {/* Player */}
        <div>
          <div className="flex items-center justify-between text-xs text-rose-200/80 mb-1.5">
            <span className="font-bold uppercase tracking-wider">Votre main</span>
            <span className="font-extrabold text-amber-300 tabular-nums">
              {playerHand.length > 0 ? playerTotal : '—'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 min-h-[4rem]">
            {playerHand.length === 0 ? (
              <span className="text-xs text-rose-300/60 self-center">Misez puis distribuez les cartes.</span>
            ) : (
              playerHand.map((card, i) => <CardPill key={`p-${i}`} card={card} />)
            )}
          </div>
        </div>
      </div>

      {outcome && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            outcome.status === 'win' || outcome.status === 'blackjack'
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : outcome.status === 'push'
                ? 'bg-amber-950/80 border-amber-400/50 text-amber-200'
                : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {outcome.message}
        </div>
      )}

      {phase !== 'playing' ? (
        <>
          <BetControls bet={bet} balance={balance} disabled={false} onChangeBet={onChangeBet} />
          <button
            type="button"
            disabled={!canDeal}
            onClick={handleDeal}
            className="w-full py-3.5 rounded-xl font-extrabold text-base text-[#24060d] bg-amber-400 hover:bg-amber-300 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed shadow-[0_6px_20px_rgba(245,158,11,0.35)]"
          >
            Distribuer ({balance <= 0 ? 0 : bet} bonbons)
          </button>
        </>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleHit}
            className="py-3 rounded-xl font-extrabold text-sm text-[#24060d] bg-amber-400 hover:bg-amber-300 cursor-pointer"
          >
            Tirer
          </button>
          <button
            type="button"
            onClick={handleStand}
            className="py-3 rounded-xl font-extrabold text-sm text-amber-100 bg-rose-700 hover:bg-rose-600 cursor-pointer"
          >
            Rester
          </button>
          <button
            type="button"
            disabled={!canDouble}
            onClick={handleDouble}
            className="py-3 rounded-xl font-extrabold text-sm text-amber-200 bg-[#3a0a18] border border-amber-400/50 hover:bg-[#521023] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            Doubler
          </button>
        </div>
      )}
    </div>
  );
};
