import React from 'react';
import { CandyCoinIcon } from './CandyIcons';

interface PauseModalProps {
  candies: number;
  onResume: () => void;
  onResetRun: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ candies, onResume, onResetRun, onReturnTitle }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-sm rounded-2xl p-6 text-center"
        style={{
          background: 'rgba(26, 6, 12, 0.96)',
          border: '2px solid rgba(245, 196, 81, 0.65)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.8)',
        }}
      >
        <h2 id="pause-title" className="font-display text-2xl font-bold text-amber-300 mb-1">
          Pause
        </h2>
        <p className="text-xs uppercase tracking-widest text-rose-200/75 mb-5">Salon Candy Casino</p>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#380b18] border border-amber-400/30 mb-6">
          <CandyCoinIcon className="w-5 h-5" />
          <span className="text-sm text-amber-100">
            Solde : <strong className="tabular-nums text-amber-300">{candies}</strong> bonbons
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl font-bold text-[#24060d] bg-amber-400 hover:bg-amber-300 cursor-pointer"
          >
            Reprendre
          </button>
          <button
            type="button"
            onClick={onResetRun}
            className="w-full py-2.5 rounded-xl font-semibold text-amber-200 bg-[#420c1c] hover:bg-[#571226] border border-amber-400/35 cursor-pointer"
          >
            Réinitialiser la partie (100 bonbons)
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-xl font-medium text-rose-200/85 hover:text-amber-100 hover:bg-white/5 cursor-pointer"
          >
            Écran titre
          </button>
        </div>
      </div>
    </div>
  );
};
