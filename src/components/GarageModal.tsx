import React from 'react';
import { Car, Check, Gauge, Navigation, Sparkles, X } from 'lucide-react';
import { GARAGE_CARS, GarageCarConfig } from '../game/garage';
import { CandyCoinIcon } from './CandyIcons';

interface GarageModalProps {
  balance: number;
  ownedCarIds: string[];
  selectedCarId: string | null;
  onBuyCar: (car: GarageCarConfig) => void;
  onDriveCar: (car: GarageCarConfig) => void;
  onClose: () => void;
}

const RatingDots: React.FC<{ value: number; max?: number; activeClass: string }> = ({
  value,
  max = 5,
  activeClass,
}) => (
  <span className="inline-flex items-center gap-1" aria-label={`${value} sur ${max}`}>
    {Array.from({ length: max }).map((_, idx) => (
      <span
        key={idx}
        className={`w-2.5 h-1.5 rounded-full ${idx < value ? activeClass : 'bg-white/15'}`}
      />
    ))}
  </span>
);

export const GarageModal: React.FC<GarageModalProps> = ({
  balance,
  ownedCarIds,
  selectedCarId,
  onBuyCar,
  onDriveCar,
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
        aria-labelledby="garage-modal-title"
        data-testid="garage-modal"
        className="w-full max-w-3xl max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(14, 23, 38, 0.98)',
          border: '2px solid rgba(56, 189, 248, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-sky-300/85 font-bold">
              Concessionnaire · Candy City
            </span>
            <h2
              id="garage-modal-title"
              className="font-display text-2xl font-extrabold text-amber-300 flex items-center gap-2"
            >
              <Car className="w-6 h-6 text-sky-400" />
              Garage Candy Motors
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#182740] border border-amber-400/40">
              <CandyCoinIcon className="w-5 h-5" />
              <span data-testid="garage-balance" className="text-sm font-extrabold tabular-nums text-amber-300">
                {balance}
              </span>
            </div>
            <button
              type="button"
              aria-label="Fermer le garage"
              onClick={onClose}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#1e293b] hover:bg-[#334155] text-sky-200 border border-sky-400/35 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-xs text-sky-100/80 mb-4">
          Dépensez vos bonbons pour acquérir votre voiture de rêve. Une fois achetée, prenez le volant directement
          sur le Boulevard du Casino (touche <strong className="text-amber-300">[F]</strong> pour descendre ou remonter).
        </p>

        {/* Vehicle Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {GARAGE_CARS.map((car) => {
            const owned = ownedCarIds.includes(car.id);
            const active = selectedCarId === car.id;
            const canAfford = balance >= car.price;

            return (
              <div
                key={car.id}
                data-testid={`garage-card-${car.id}`}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-[#172e47] border-sky-300'
                    : owned
                      ? 'bg-[#13253b] border-emerald-400/45'
                      : 'bg-[#121e31] border-sky-400/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-5 h-5 rounded-lg border border-white/30 shrink-0 shadow"
                        style={{ backgroundColor: car.accentCss }}
                      />
                      <h3 className="text-sm font-extrabold text-amber-100 truncate">{car.name}</h3>
                    </div>
                    {owned && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold shrink-0">
                        <Check className="w-3 h-3" />
                        Acquis
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed mb-3">{car.tagline}</p>

                  <div className="space-y-1.5 text-[11px] text-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-sky-200/80">
                        <Gauge className="w-3 h-3" /> Vitesse
                      </span>
                      <RatingDots value={car.speedRating} activeClass="bg-amber-400" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-sky-200/80">
                        <Sparkles className="w-3 h-3" /> Maniabilité
                      </span>
                      <RatingDots value={car.handlingRating} activeClass="bg-sky-400" />
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                  {owned ? (
                    <button
                      type="button"
                      data-testid={`drive-car-${car.id}`}
                      onClick={() => onDriveCar(car)}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {active ? 'Conduire maintenant' : 'Sortir & Conduire'}
                    </button>
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold tabular-nums text-amber-300">
                        <CandyCoinIcon className="w-4 h-4" />
                        {car.price}
                      </span>
                      <button
                        type="button"
                        data-testid={`buy-car-${car.id}`}
                        disabled={!canAfford}
                        onClick={() => onBuyCar(car)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors ${
                          canAfford
                            ? 'bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer'
                            : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? `Acheter · ${car.price}` : 'Bonbons insuffisants'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
