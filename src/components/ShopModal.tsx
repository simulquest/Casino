import React from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { CandyCoinIcon } from './CandyIcons';
import { ShopConfig, ShopItem, getPerkLevel, nextPerkPrice, validatePurchase } from '../game/shop';

interface ShopModalProps {
  shop: ShopConfig;
  balance: number;
  perkLevels: Record<string, number>;
  onBuy: (item: ShopItem) => void;
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({ shop, balance, perkLevels, onBuy, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 bg-black/65"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-title"
        data-testid="shop-modal"
        className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-4 sm:p-6"
        style={{
          background: 'rgba(24, 8, 10, 0.97)',
          border: `2px solid ${shop.accentCss}bb`,
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <span className="block text-[10px] uppercase tracking-[0.18em] font-bold" style={{ color: shop.accentCss }}>
              Boutique · {shop.keeper}
            </span>
            <h2 id="shop-title" className="font-display text-xl sm:text-2xl font-extrabold text-amber-300 leading-tight flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              {shop.name}
            </h2>
            <div className="flex items-center gap-1.5 mt-1 text-sm font-extrabold text-amber-200">
              <CandyCoinIcon className="w-5 h-5" />
              <span data-testid="shop-balance" className="tabular-nums">{balance}</span>
              <span className="text-xs font-semibold text-amber-200/70">bonbons</span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fermer la boutique"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Items */}
        <div className="space-y-2.5">
          {shop.items.map((item) => {
            const level = item.effect.kind === 'perk' ? getPerkLevel(perkLevels, item.effect.perkId) : 0;
            const check = validatePurchase(balance, item, level);
            const maxed = item.effect.kind === 'perk' && level >= (item.maxLevel ?? 1);
            return (
              <div
                key={item.id}
                data-testid={`shop-item-${item.id}`}
                className="p-3 rounded-xl bg-[#1d050c] border border-amber-400/25"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="min-w-0">
                    <span className="block text-sm font-extrabold text-amber-200">
                      {item.name}
                      {item.effect.kind === 'perk' && (
                        <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#340915] text-amber-300 border border-amber-400/30">
                          Niv. {level}/{item.maxLevel ?? 1}
                        </span>
                      )}
                    </span>
                    <span className="block text-[11px] text-rose-200/80 leading-snug mt-0.5">{item.desc}</span>
                  </div>
                  <button
                    type="button"
                    data-testid={`shop-buy-${item.id}`}
                    disabled={!check.ok || maxed}
                    onClick={() => onBuy(item)}
                    className="shrink-0 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-95 border"
                    style={{
                      background: check.ok && !maxed ? shop.accentCss : '#340915',
                      color: check.ok && !maxed ? '#24060d' : '#fde68a',
                      borderColor: `${shop.accentCss}88`,
                    }}
                  >
                    {maxed ? (
                      'MAX'
                    ) : (
                      <>
                        <CandyCoinIcon className="w-3.5 h-3.5 inline mr-1 -mt-0.5" />
                        {check.cost}
                      </>
                    )}
                  </button>
                </div>
                {item.effect.kind === 'perk' && !maxed && (
                  <span className="block text-[10px] text-amber-200/60">
                    Prix du niveau {level + 1} : {nextPerkPrice(item, level)} bonbons (double à chaque niveau)
                  </span>
                )}
                {!check.ok && !maxed && check.reason && (
                  <span className="block text-[10px] text-rose-300/80 font-semibold">{check.reason}</span>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-center text-[10px] text-amber-200/60">
          Les bonus permanents sont sauvegardés avec votre progression.
        </p>
      </div>
    </div>
  );
};
