import React, { useEffect, useState } from 'react';
import { CandyCoinIcon } from './CandyIcons';

interface LoadingScreenProps {
  onComplete: () => void;
}

const LOADING_TIPS = [
  'Préparation des bonbons magiques...',
  'Polissage des machines à sous et jetons...',
  'Ouverture des couloirs et salles secrètes...',
  'Inspection de l aérodrome Candy Wing...',
  'Allumage des moteurs de la monoplace...',
  'Bienvenue dans Candy Casino !',
];

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [tipIdx, setTipIdx] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const startTime = performance.now();
    const duration = 1400; // 1.4 secondes de chargement fluide

    const interval = setInterval(() => {
      const elapsed = performance.now() - startTime;
      const ratio = Math.min(1, elapsed / duration);
      const currentPct = Math.round(ratio * 100);
      setProgress(currentPct);

      const tipStep = Math.min(LOADING_TIPS.length - 1, Math.floor(ratio * LOADING_TIPS.length));
      setTipIdx(tipStep);

      if (ratio >= 1) {
        clearInterval(interval);
        setFadingOut(true);
        setTimeout(() => {
          onComplete();
        }, 400);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [onComplete]);

  const handleSkip = () => {
    if (fadingOut) return;
    setFadingOut(true);
    setTimeout(() => {
      onComplete();
    }, 300);
  };

  return (
    <div
      data-testid="loading-screen"
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'radial-gradient(circle at center, #2e0816 0%, #120409 100%)',
      }}
    >
      {/* Background ambient glowing soft orbs */}
      <div className="absolute w-72 h-72 rounded-full bg-rose-600/15 blur-3xl pointer-events-none animate-pulse" />
      <div className="absolute w-80 h-80 rounded-full bg-amber-500/15 blur-3xl pointer-events-none animate-pulse" style={{ animationDelay: '0.6s' }} />

      <div className="relative z-10 max-w-md w-full flex flex-col items-center">
        {/* Animated Rotating Candy Logo Emblem */}
        <div className="relative mb-6">
          <div className="absolute inset-0 rounded-full bg-amber-400/20 blur-xl animate-ping" />
          <svg
            viewBox="0 0 96 96"
            className="w-28 h-28 sm:w-32 sm:h-32 drop-shadow-[0_10px_25px_rgba(245,158,11,0.5)] animate-bounce"
            style={{ animationDuration: '2.5s' }}
            aria-hidden="true"
          >
            <circle cx="48" cy="48" r="44" fill="#380412" stroke="#f5c451" strokeWidth="4" />
            <circle cx="48" cy="48" r="36" fill="none" stroke="rgba(253, 230, 138, 0.4)" strokeWidth="2" strokeDasharray="6 6" />
            <path
              d="M26 58L32 32L42 42L48 26L54 42L64 32L70 58H26Z"
              fill="#fbbf24"
              stroke="#24060d"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <ellipse cx="48" cy="66" rx="14" ry="7" fill="#fb7185" stroke="#24060d" strokeWidth="2" />
            <path d="M32 66L24 60V72L32 66ZM64 66L72 60V72L64 66Z" fill="#fde047" stroke="#24060d" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Title */}
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-amber-300 drop-shadow-[0_2px_10px_rgba(245,158,11,0.6)] mb-2">
          CANDY CASINO
        </h1>
        <p className="text-xs sm:text-sm uppercase tracking-[0.25em] text-rose-200/80 font-semibold mb-8">
          Salon Privé & Ville 3D Low-Poly
        </p>

        {/* Progress Bar Container */}
        <div className="w-full max-w-xs bg-[#1a050c] rounded-full p-1 border border-amber-400/40 shadow-inner mb-4">
          <div
            className="h-3.5 rounded-full bg-gradient-to-r from-amber-500 via-rose-500 to-amber-300 transition-all duration-75 shadow-[0_0_12px_rgba(245,158,11,0.8)]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Percentage & Dynamic Tip */}
        <div className="flex items-center justify-between w-full max-w-xs px-1 text-xs font-bold text-amber-200/90 mb-4 tabular-nums">
          <span className="flex items-center gap-1.5 text-rose-200/80">
            <CandyCoinIcon className="w-3.5 h-3.5" />
            Chargement...
          </span>
          <span className="text-amber-300">{progress}%</span>
        </div>

        <p className="text-xs italic text-amber-100/70 animate-pulse min-h-[1.5rem] mb-6">
          {LOADING_TIPS[tipIdx]}
        </p>

        <p className="text-[11px] text-amber-200/50 tracking-wide uppercase">
          [ Cliquer n'importe où pour passer ]
        </p>
      </div>
    </div>
  );
};
