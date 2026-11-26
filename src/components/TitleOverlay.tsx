import React from 'react';
import { CandyCoinIcon } from './CandyIcons';

interface TitleOverlayProps {
  candies: number;
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ candies, onStart }) => {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none p-5 sm:p-10">
      {/* Subtle dark gradient vignette on top-left for crisp legibility over 3D live tour */}
      <div
        className="max-w-md rounded-2xl p-5 sm:p-7 pointer-events-auto"
        style={{
          background: 'rgba(22, 5, 11, 0.84)',
          border: '1.5px solid rgba(245, 196, 81, 0.55)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* Bespoke Inline SVG Emblem Lockup */}
        <div className="flex items-center gap-3.5 mb-4">
          <svg viewBox="0 0 64 64" className="w-14 h-14 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r="29" fill="#4a091b" stroke="#f5c451" strokeWidth="3" />
            <circle cx="32" cy="32" r="23" fill="none" stroke="rgba(253, 230, 138, 0.45)" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M18 39L21 22L28 29L32 19L36 29L43 22L46 39H18Z" fill="#fbbf24" stroke="#2a0812" strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="32" cy="44" rx="10" ry="5" fill="#fb7185" stroke="#2a0812" strokeWidth="1.6" />
            <path d="M21 44L16 40V48L21 44ZM43 44L48 40V48L43 44Z" fill="#fde047" stroke="#2a0812" strokeWidth="1.2" />
          </svg>
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-amber-300 leading-none">
              CANDY CASINO
            </h1>
            <p className="text-xs sm:text-sm uppercase tracking-[0.2em] text-rose-200/80 mt-1.5 font-semibold">
              Salon Privé 3D
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-amber-100/90 text-sm mb-5">
          <CandyCoinIcon className="w-5 h-5 shrink-0" />
          <span>
            Solde prêt : <strong className="tabular-nums text-amber-300">{candies}</strong> bonbons
          </span>
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="w-full py-3.5 px-6 rounded-xl font-bold text-base tracking-wide text-[#24060d] bg-amber-400 hover:bg-amber-300 active:scale-[0.98] transition-transform cursor-pointer shadow-[0_6px_22px_rgba(245,158,11,0.45)]"
        >
          Entrer dans le Casino
        </button>
      </div>

      {/* Single flat borderless control hint line */}
      <div className="w-full text-center pb-1">
        <p className="inline-block px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium text-amber-100/90 bg-[#1a050c]/80">
          ZQSD / Flèches Déplacer · Maj Sprint · Espace Dash · E Interagir · J Défis · V Vestiaire · Tab Carte
        </p>
      </div>
    </div>
  );
};
