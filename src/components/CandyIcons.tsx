import React from 'react';
import { MemoryCandyId, SlotSymbolId } from '../game/minigames';

export const CandyCoinIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M5.5 12L2.2 8.5L3.8 12L2.2 15.5L5.5 12ZM18.5 12L21.8 8.5L20.2 12L21.8 15.5L18.5 12Z"
      fill="#f59e0b"
      stroke="#2a0812"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <ellipse cx="12" cy="12" rx="6.6" ry="5" fill="#fb7185" stroke="#2a0812" strokeWidth="1.5" />
    <path d="M9.2 7.6C10.5 9.8 10.5 14.2 9.2 16.4" stroke="#fef3c7" strokeWidth="1.7" strokeLinecap="round" fill="none" />
    <path d="M14.2 7.5C15.5 9.8 15.5 14.2 14.2 16.5" stroke="#fde047" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    <ellipse cx="10.8" cy="10" rx="2.2" ry="0.9" fill="rgba(255,255,255,0.45)" />
  </svg>
);

export const SlotSymbolSvg: React.FC<{ id: SlotSymbolId; className?: string }> = ({ id, className = 'w-10 h-10' }) => {
  switch (id) {
    case 'crown':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path
            d="M4 23L6 10L12 16L16 7L20 16L26 10L28 23H4Z"
            fill="#fbbf24"
            stroke="#2a0812"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <rect x="4" y="23" width="24" height="4" rx="1.5" fill="#f59e0b" stroke="#2a0812" strokeWidth="1.5" />
          <circle cx="16" cy="17" r="2.2" fill="#e11d48" />
        </svg>
      );
    case 'cupcake':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M8 17H24L22 27H10L8 17Z" fill="#d97706" stroke="#2a0812" strokeWidth="1.6" strokeLinejoin="round" />
          <path
            d="M6 17C6 12.5 10 9.5 16 9.5C22 9.5 26 12.5 26 17Z"
            fill="#f472b6"
            stroke="#2a0812"
            strokeWidth="1.6"
          />
          <circle cx="16" cy="7.5" r="2.8" fill="#e11d48" stroke="#2a0812" strokeWidth="1.3" />
        </svg>
      );
    case 'lollipop':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <line x1="16" y1="18" x2="16" y2="29" stroke="#fef3c7" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="16" cy="12" r="8" fill="#fb7185" stroke="#2a0812" strokeWidth="1.7" />
          <path d="M16 12C16 9.5 19 9.5 19 12C19 15 13 15 13 11.5C13 8 21 7.5 21 12.5" stroke="#fffbeb" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'donut':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="10" fill="#d97706" stroke="#2a0812" strokeWidth="1.7" />
          <path d="M7 15C8 10 12 7 16 7C21 7 25 10 25 15C22 17 20 15 18 16C15 17 14 15 11 16C9 17 8 16 7 15Z" fill="#c084fc" />
          <circle cx="16" cy="16" r="3.6" fill="#1b0610" stroke="#2a0812" strokeWidth="1.5" />
        </svg>
      );
    case 'chocolate':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="6" y="5" width="20" height="22" rx="3" fill="#78350f" stroke="#2a0812" strokeWidth="1.7" />
          <line x1="16" y1="6" x2="16" y2="26" stroke="#451a03" strokeWidth="1.6" />
          <line x1="7" y1="13" x2="25" y2="13" stroke="#451a03" strokeWidth="1.6" />
          <line x1="7" y1="20" x2="25" y2="20" stroke="#451a03" strokeWidth="1.6" />
          <path d="M6 19L26 16V27H6V19Z" fill="#f59e0b" opacity="0.88" />
        </svg>
      );
    case 'candy':
    default:
      return <CandyCoinIcon className={className} />;
  }
};

export const MemoryCandySvg: React.FC<{ id: MemoryCandyId; className?: string }> = ({ id, className = 'w-9 h-9' }) => {
  switch (id) {
    case 'strawberry':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <path d="M16 27C10 24 7 18 8 13C9 9 13 8 16 9C19 8 23 9 24 13C25 18 22 24 16 27Z" fill="#fb7185" stroke="#2a0812" strokeWidth="1.6" />
          <path d="M12 9L16 5L20 9L16 10.5Z" fill="#34d399" stroke="#2a0812" strokeWidth="1.3" />
          <circle cx="13" cy="15" r="1" fill="#fffbeb" />
          <circle cx="19" cy="15" r="1" fill="#fffbeb" />
          <circle cx="16" cy="20" r="1" fill="#fffbeb" />
        </svg>
      );
    case 'mint':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <circle cx="16" cy="16" r="10" fill="#34d399" stroke="#064e3b" strokeWidth="1.7" />
          <path d="M16 6V26M6 16H26" stroke="#ecfdf5" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16" cy="16" r="3.5" fill="#065f46" />
        </svg>
      );
    case 'caramel':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <rect x="7" y="9" width="18" height="14" rx="4" fill="#f59e0b" stroke="#451a03" strokeWidth="1.7" />
          <path d="M10 13H22" stroke="#fef3c7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'lemon':
      return (
        <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="11" ry="8" transform="rotate(-25 16 16)" fill="#fde047" stroke="#422006" strokeWidth="1.7" />
          <path d="M11 16C13 13 19 13 21 16" stroke="#fef9c3" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
};
