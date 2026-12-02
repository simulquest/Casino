import React from 'react';
import { Compass, MapPin, Navigation, X } from 'lucide-react';
import { TRAIN_STATIONS } from '../game/trainSystem';

interface TrainModalProps {
  currentStationId: string | null;
  isRidingTrain: boolean;
  nearTrain: boolean;
  stoppedStationName: string | null;
  onTravelToStation: (stationId: string) => void;
  onBoardTrain: () => void;
  onClose: () => void;
}

export const TrainModal: React.FC<TrainModalProps> = ({
  currentStationId,
  isRidingTrain,
  nearTrain,
  stoppedStationName,
  onTravelToStation,
  onBoardTrain,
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
        aria-labelledby="train-modal-title"
        data-testid="train-modal"
        className="w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(22, 8, 14, 0.98)',
          border: '2px solid rgba(251, 191, 36, 0.78)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-amber-300/85 font-bold">
              Réseau Ferroviaire · Candy City
            </span>
            <h2
              id="train-modal-title"
              className="font-display text-2xl font-extrabold text-amber-300 flex items-center gap-2"
            >
              <Compass className="w-6 h-6 text-rose-400" />
              Candy Express · 5 Gares
            </h2>
            <p className="text-xs text-rose-100/80 mt-1">
              Voyagez instantanément vers n’importe quelle gare de la ville ou montez à bord du train panoramique avec <strong className="text-amber-300">[F]</strong>.
              {stoppedStationName ? ` Train actuellement à quai : ${stoppedStationName}.` : ''}
            </p>
          </div>
          <button
            type="button"
            aria-label="Fermer la carte des gares"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {nearTrain && !isRidingTrain && (
          <div className="mb-4 p-3.5 rounded-xl bg-[#13324a] border border-sky-400/60 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-extrabold text-sky-200">Le Candy Express est juste à côté !</div>
              <div className="text-xs text-sky-100/80">
                Montez dans le wagon panoramique pour admirer toute la ville en mouvement.
              </div>
            </div>
            <button
              type="button"
              data-testid="modal-board-train-btn"
              onClick={onBoardTrain}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer shrink-0"
            >
              Monter à bord [F]
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {TRAIN_STATIONS.map((st, idx) => {
            const isHere = currentStationId === st.id;
            return (
              <div
                key={st.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  isHere
                    ? 'bg-[#461022] border-amber-300'
                    : 'bg-[#2a0914] border-amber-400/30 hover:border-amber-300/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200 truncate">
                    <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>
                      {idx + 1}. {st.shortName}
                    </span>
                  </div>
                  <div className="text-[11px] text-rose-100/75 mt-0.5 line-clamp-2">{st.description}</div>
                </div>

                {isHere && !isRidingTrain ? (
                  <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-400/20 text-amber-300 shrink-0">
                    Ici
                  </span>
                ) : (
                  <button
                    type="button"
                    data-testid={`travel-${st.id}`}
                    onClick={() => onTravelToStation(st.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer shrink-0"
                  >
                    <Navigation className="w-3 h-3" />
                    Aller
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
