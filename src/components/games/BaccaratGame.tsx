import React, { useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import {
  BaccaratBetSide,
  BaccaratResult,
  PlayingCard,
  baccaratHandScore,
  drawPlayingCard,
  evaluateBaccarat,
  validateBet,
} from '../../game/minigames';
import { BetControls } from './BetControls';

interface BaccaratGameProps {
  balance: number;
  bet: number;
  onChangeBet: (next: number) => void;
  onApplyOutcome: (bet: number, payout: number, wonBig: boolean) => void;
}

const SIDE_OPTIONS: Array<{ id: BaccaratBetSide; label: string; odds: string; accent: string }> = [
  { id: 'player', label: 'Joueur', odds: '×2', accent: '#38bdf8' },
  { id: 'tie', label: 'Égalité', odds: '×8', accent: '#fde047' },
  { id: 'banker', label: 'Banque', odds: '×1.95', accent: '#f472b6' },
];

function MiniCard({ card }: { card: PlayingCard }) {
  const isRed = card.suit === '♥' || card.suit === '♦';
  return (
    <div
      className={`w-12 h-16 rounded-lg bg-[#fff5eb] border-2 border-amber-300/60 shadow flex flex-col items-center justify-center ${
        isRed ? 'text-rose-600' : 'text-slate-900'
      }`}
    >
      <span className="text-sm font-extrabold leading-none">{card.rank}</span>
      <span className="text-base leading-tight">{card.suit}</span>
    </div>
  );
}

export const BaccaratGame: React.FC<BaccaratGameProps> = ({ balance, bet, onChangeBet, onApplyOutcome }) => {
  const [side, setSide] = useState<BaccaratBetSide>('player');
  const [dealing, setDealing] = useState(false);
  const [result, setResult] = useState<BaccaratResult | null>(null);
  const canPlay = validateBet(bet, balance).valid;

  const dealHand = () => {
    const check = validateBet(bet, balance);
    if (!check.valid || dealing) return;
    const wager = check.clampedBet;
    setDealing(true);
    setResult(null);
    soundEngine.playCardFlip();

    window.setTimeout(() => {
      const pCards: PlayingCard[] = [drawPlayingCard(), drawPlayingCard()];
      const bCards: PlayingCard[] = [drawPlayingCard(), drawPlayingCard()];
      const pInit = baccaratHandScore(pCards);
      const bInit = baccaratHandScore(bCards);
      if (pInit < 8 && bInit < 8) {
        if (pInit <= 5) pCards.push(drawPlayingCard());
        if (bInit <= 5) bCards.push(drawPlayingCard());
      }
      const res = evaluateBaccarat(pCards, bCards, side, wager);
      setResult(res);
      setDealing(false);
      onApplyOutcome(wager, res.payout, res.status === 'win' && res.payout >= wager * 2);
      if (res.status === 'win') soundEngine.playWin(res.payout >= wager * 4);
      else if (res.status === 'push') soundEngine.playClick();
      else soundEngine.playLoss();
    }, 520);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-[#0b132b] border-2 border-cyan-400/50 space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {SIDE_OPTIONS.map((opt) => {
            const active = side === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={dealing}
                onClick={() => {
                  setSide(opt.id);
                  soundEngine.playClick();
                }}
                className={`py-2 px-2 rounded-xl border text-center cursor-pointer transition-all ${
                  active ? 'bg-cyan-500/20 border-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.28)]' : 'bg-[#121f3d] border-cyan-400/25 hover:bg-[#192b52]'
                }`}
              >
                <span className="block text-xs font-extrabold text-cyan-100">{opt.label}</span>
                <span className="block text-[11px] font-bold" style={{ color: opt.accent }}>
                  {opt.odds}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="p-2.5 rounded-xl bg-[#111c3a] border border-cyan-400/25 text-center">
            <span className="block text-[10px] uppercase tracking-wider text-cyan-200/80 mb-1.5">
              Joueur {result ? `(${result.playerScore})` : ''}
            </span>
            <div className="flex items-center justify-center gap-1.5 min-h-[64px]">
              {result ? (
                result.playerCards.map((c, idx) => <MiniCard key={`p-${idx}`} card={c} />)
              ) : (
                <span className="text-xs text-cyan-300/45">{dealing ? 'Distribution…' : '2 à 3 cartes'}</span>
              )}
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-[#111c3a] border border-pink-400/25 text-center">
            <span className="block text-[10px] uppercase tracking-wider text-pink-200/80 mb-1.5">
              Banque {result ? `(${result.bankerScore})` : ''}
            </span>
            <div className="flex items-center justify-center gap-1.5 min-h-[64px]">
              {result ? (
                result.bankerCards.map((c, idx) => <MiniCard key={`b-${idx}`} card={c} />)
              ) : (
                <span className="text-xs text-pink-300/45">{dealing ? 'Distribution…' : '2 à 3 cartes'}</span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="baccarat-deal"
          disabled={!canPlay || dealing}
          onClick={dealHand}
          className="w-full py-3 rounded-xl text-sm font-extrabold uppercase tracking-wider bg-cyan-400 text-[#091529] hover:bg-cyan-300 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-95"
        >
          {dealing ? 'Distribution en cours…' : 'Distribuer le Banco'}
        </button>
      </div>

      {result && (
        <div
          data-testid="game-outcome"
          className={`p-3 rounded-xl text-center text-sm font-bold border ${
            result.status === 'win'
              ? 'bg-emerald-950/80 border-emerald-400/50 text-emerald-200'
              : result.status === 'push'
                ? 'bg-amber-950/75 border-amber-400/45 text-amber-200'
                : 'bg-rose-950/80 border-rose-400/35 text-rose-200'
          }`}
        >
          {result.message}
        </div>
      )}

      <BetControls bet={bet} balance={balance} disabled={dealing} onChangeBet={onChangeBet} />
    </div>
  );
};
