import React from 'react';
import { Check, Lock, Shirt, X } from 'lucide-react';
import { OUTFITS, OutfitConfig } from '../game/progression';
import { CandyCoinIcon } from './CandyIcons';
import { MobilePanelNav, NavigableMobilePanel } from './MobilePanelNav';

interface WardrobeModalProps {
  balance: number;
  unlockedOutfits: string[];
  equippedOutfitId: string;
  claimableQuestsCount?: number;
  dailyGiftReady?: boolean;
  onSwitchPanel?: (panel: NavigableMobilePanel) => void;
  onSelectOrBuy: (outfit: OutfitConfig) => void;
  onClose: () => void;
}

export const WardrobeModal: React.FC<WardrobeModalProps> = ({
  balance,
  unlockedOutfits,
  equippedOutfitId,
  claimableQuestsCount = 0,
  dailyGiftReady = false,
  onSwitchPanel,
  onSelectOrBuy,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/70"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="wardrobe-title"
        data-testid="wardrobe-modal"
        className="w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(24, 6, 12, 0.98)',
          border: '2px solid rgba(245, 196, 81, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {onSwitchPanel && (
          <MobilePanelNav
            active="wardrobe"
            claimableCount={claimableQuestsCount}
            dailyReady={dailyGiftReady}
            onSelect={onSwitchPanel}
          />
        )}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-amber-300/80 font-bold">
              Personnalisation 3D
            </span>
            <h2 id="wardrobe-title" className="font-display text-2xl font-extrabold text-amber-300 flex items-center gap-2">
              <Shirt className="w-6 h-6" />
              Vestiaire du Baron
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer le vestiaire"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#340a16] border border-amber-400/30 mb-4 text-xs">
          <span className="text-rose-100/85">Changez instantanément la tenue de votre personnage 3D.</span>
          <span className="inline-flex items-center gap-1.5 font-extrabold tabular-nums text-amber-300 shrink-0 ml-2">
            <CandyCoinIcon className="w-4 h-4" />
            {balance}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {OUTFITS.map((outfit) => {
            const unlocked = unlockedOutfits.includes(outfit.id);
            const equipped = equippedOutfitId === outfit.id;
            const canAfford = balance >= outfit.cost;

            return (
              <div
                key={outfit.id}
                className={`p-3.5 rounded-xl border transition-colors ${
                  equipped
                    ? 'bg-[#460d1f] border-amber-300'
                    : 'bg-[#2f0814] border-amber-400/25'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-11 h-11 rounded-xl shrink-0 border-2 flex items-center justify-center"
                    style={{
                      backgroundColor: outfit.swatchCss,
                      borderColor: outfit.accentCss,
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full"
                      style={{ backgroundColor: outfit.accentCss }}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-amber-100 truncate">{outfit.name}</div>
                    <div className="text-[11px] text-rose-200/75 truncate">{outfit.subtitle}</div>
                  </div>
                </div>

                {equipped ? (
                  <div className="w-full py-2 rounded-lg text-center text-xs font-extrabold text-emerald-300 bg-emerald-950/60 border border-emerald-400/40 inline-flex items-center justify-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    Équipée
                  </div>
                ) : unlocked ? (
                  <button
                    type="button"
                    data-testid={`equip-outfit-${outfit.id}`}
                    onClick={() => onSelectOrBuy(outfit)}
                    className="w-full py-2 rounded-lg text-xs font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer"
                  >
                    Enfiler cette tenue
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid={`buy-outfit-${outfit.id}`}
                    disabled={!canAfford}
                    onClick={() => onSelectOrBuy(outfit)}
                    className={`w-full py-2 rounded-lg text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'bg-rose-600 text-white hover:bg-rose-500 cursor-pointer'
                        : 'bg-[#1c050c] text-amber-200/40 border border-amber-400/15 cursor-not-allowed'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Débloquer ({outfit.cost} bonbons)
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
