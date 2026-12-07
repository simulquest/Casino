import React, { useMemo } from 'react';
import { Compass, Lock, Navigation, X } from 'lucide-react';
import { BOOTHS, WALKABLE_ZONES } from '../game/config';
import { MinimapSnapshot, getMinimapRects, worldToMinimap } from '../game/minimap';
import { MobilePanelNav, NavigableMobilePanel } from './MobilePanelNav';

interface WorldMapModalProps {
  snapshot: MinimapSnapshot;
  visitedRooms: string[];
  currentRoom: string;
  claimableQuestsCount?: number;
  dailyGiftReady?: boolean;
  onSwitchPanel?: (panel: NavigableMobilePanel) => void;
  onTeleport: (zoneId: string) => void;
  onClose: () => void;
}

const MAP_W = 280;
const MAP_H = 310;
const MAP_PAD = 14;

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  snapshot,
  visitedRooms,
  currentRoom,
  claimableQuestsCount = 0,
  dailyGiftReady = false,
  onSwitchPanel,
  onTeleport,
  onClose,
}) => {
  const rects = useMemo(() => getMinimapRects(MAP_W, MAP_H, MAP_PAD), []);
  const salons = useMemo(() => WALKABLE_ZONES.filter((z) => !z.id.startsWith('corridor')), []);
  const boothPoints = useMemo(
    () =>
      BOOTHS.map((b) => ({
        id: b.id,
        name: b.name,
        color: b.accentCss,
        pt: worldToMinimap(b.x, b.z, MAP_W, MAP_H, MAP_PAD),
      })),
    [],
  );

  const playerPt = worldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_W, MAP_H, MAP_PAD);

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
        aria-labelledby="worldmap-title"
        data-testid="worldmap-modal"
        className="w-full max-w-3xl max-h-[88dvh] overflow-y-auto rounded-2xl p-5 sm:p-6"
        style={{
          background: 'rgba(24, 6, 12, 0.98)',
          border: '2px solid rgba(245, 196, 81, 0.72)',
          boxShadow: '0 24px 70px rgba(0, 0, 0, 0.85)',
        }}
      >
        {onSwitchPanel && (
          <MobilePanelNav
            active="map"
            claimableCount={claimableQuestsCount}
            dailyReady={dailyGiftReady}
            onSelect={onSwitchPanel}
          />
        )}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-amber-300/80 font-bold">
              Navigation & Téléporteur VIP
            </span>
            <h2 id="worldmap-title" className="font-display text-2xl font-extrabold text-amber-300 flex items-center gap-2">
              <Compass className="w-6 h-6" />
              Grand Plan des 10 Salons
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer le grand plan"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#3a0a18] hover:bg-[#521023] text-amber-200 border border-amber-400/35 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-5 items-start">
          {/* Interactive Map SVG */}
          <div className="mx-auto p-2.5 rounded-xl bg-[#140409] border border-amber-400/35">
            <svg width={MAP_W} height={MAP_H} viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block">
              {rects.map((r) => {
                const zone = WALKABLE_ZONES.find((z) => z.id === r.id);
                const discovered = zone ? visitedRooms.includes(zone.label) || r.isCorridor : false;
                return (
                  <rect
                    key={r.id}
                    x={r.x}
                    y={r.y}
                    width={r.w}
                    height={r.h}
                    rx={r.isCorridor ? 2 : 4}
                    fill={r.isCorridor ? '#521124' : discovered ? '#4b0d20' : '#24060f'}
                    stroke="#f5c451"
                    strokeOpacity={discovered ? 0.72 : 0.25}
                    strokeWidth={1.2}
                  />
                );
              })}

              {boothPoints.map((b) => (
                <circle
                  key={b.id}
                  cx={b.pt.x}
                  cy={b.pt.y}
                  r={3.5}
                  fill={b.color}
                  stroke="#140409"
                  strokeWidth={0.9}
                />
              ))}

              <circle cx={playerPt.x} cy={playerPt.y} r={7} fill="rgba(253, 224, 71, 0.28)" />
              <circle cx={playerPt.x} cy={playerPt.y} r={4} fill="#fde047" stroke="#24060d" strokeWidth={1} />
            </svg>
            <p className="mt-2 text-[11px] text-center text-rose-200/75">
              Position actuelle : <strong className="text-amber-300">{currentRoom}</strong>
            </p>
          </div>

          {/* 10 Salons Fast Travel List */}
          <div className="space-y-2">
            <p className="text-xs text-rose-100/80 mb-2">
              Téléportez-vous instantanément vers n’importe quel salon déjà exploré ({salons.filter((s) => visitedRooms.includes(s.label)).length}/10 découverts).
            </p>
            {/* Exterior City & Garage Destinations */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  (snapshot.playerZ > 37 || snapshot.playerX < -44) && currentRoom !== 'Garage Candy Motors'
                    ? 'bg-[#0f2942] border-sky-300'
                    : 'bg-[#172036] border-sky-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-sky-200 truncate">
                    Candy City · Parvis
                  </div>
                  <div className="text-[11px] text-sky-200/75 truncate">
                    Boulevards, trafic & piétons
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-city-plaza"
                  onClick={() => onTeleport('city-plaza')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Aller
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  currentRoom === 'Garage Candy Motors'
                    ? 'bg-[#0c3a57] border-cyan-300'
                    : 'bg-[#11243a] border-cyan-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-cyan-200 truncate">
                    Garage Candy Motors
                  </div>
                  <div className="text-[11px] text-cyan-200/75 truncate">
                    Acheter & conduire une voiture
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-garage"
                  onClick={() => onTeleport('garage')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-cyan-400 text-slate-950 hover:bg-cyan-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Entrer
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  currentRoom.includes('Étage') || currentRoom.includes('Céleste') || currentRoom.includes('Néon') || currentRoom.includes('Galerie') || currentRoom.includes('Escalier')
                    ? 'bg-[#1e2a4a] border-indigo-300'
                    : 'bg-[#131b33] border-indigo-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-indigo-200 truncate">
                    Étage Mezzanine
                  </div>
                  <div className="text-[11px] text-indigo-200/75 truncate">
                    Poker, Bataille & Arcade rétro
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-mezzanine"
                  onClick={() => onTeleport('mezzanine')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-indigo-400 text-slate-950 hover:bg-indigo-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Monter
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  currentRoom.includes('Circuit') || currentRoom.includes('Pavillon') || currentRoom.includes('Route du Circuit')
                    ? 'bg-[#3a1d08] border-orange-300'
                    : 'bg-[#241206] border-orange-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-orange-200 truncate">
                    Circuit & Paris
                  </div>
                  <div className="text-[11px] text-orange-200/75 truncate">
                    Grand Prix & Totalisateur
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-circuit"
                  onClick={() => onTeleport('circuit')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-orange-400 text-slate-950 hover:bg-orange-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Aller
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 sm:col-span-2 ${
                  currentRoom.includes('Aérodrome') || currentRoom.includes('Piste') || currentRoom.includes('Héliport')
                    ? 'bg-[#09323d] border-teal-300'
                    : 'bg-[#0b1f29] border-teal-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-teal-200 truncate">
                    Aérodrome Candy Wing
                  </div>
                  <div className="text-[11px] text-teal-200/75 truncate">
                    2 pistes, 2 Avions, 2 Hélicos & trafic aérien IA
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-airport"
                  onClick={() => onTeleport('airport')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-teal-400 text-slate-950 hover:bg-teal-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Décoller
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  currentRoom.includes('Marché de Noël') || currentRoom.includes('Faubourg Polaire')
                    ? 'bg-[#3b0f1b] border-rose-300'
                    : 'bg-[#260b14] border-rose-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-rose-200 truncate">
                    Marché de Noël
                  </div>
                  <div className="text-[11px] text-rose-200/75 truncate">
                    Chalets, sapin & faubourg ouest
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-west-market"
                  onClick={() => onTeleport('west-market')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-rose-400 text-slate-950 hover:bg-rose-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Aller
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  currentRoom.includes('Patinoire')
                    ? 'bg-[#0c354c] border-sky-300'
                    : 'bg-[#0c2130] border-sky-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-sky-200 truncate">
                    Patinoire de Noël
                  </div>
                  <div className="text-[11px] text-sky-200/75 truncate">
                    Glace illuminée & quartier sud-ouest
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-ice-rink"
                  onClick={() => onTeleport('ice-rink')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-sky-400 text-slate-950 hover:bg-sky-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Glisser
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 sm:col-span-2 ${
                  currentRoom.includes('Nord-Ouest') || currentRoom.includes('Étoile Polaire')
                    ? 'bg-[#103025] border-emerald-300'
                    : 'bg-[#0b1f18] border-emerald-400/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-emerald-200 truncate">
                    Quartier Nord-Ouest · Chalet du Père Noël
                  </div>
                  <div className="text-[11px] text-emerald-200/75 truncate">
                    Atelier des Jouets, Musée du Sucre & Parc Ouest
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-nw-quarter"
                  onClick={() => onTeleport('nw-quarter')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-emerald-400 text-slate-950 hover:bg-emerald-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Aller
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 sm:col-span-2 ${
                  currentRoom.includes('Mont Bonbon') || currentRoom.includes('Ski')
                    ? 'bg-[#0b2f4a] border-cyan-300'
                    : 'bg-[#091c2e] border-cyan-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-cyan-200 truncate">
                    Mont Bonbon · 3 Pistes & Course
                  </div>
                  <div className="text-[11px] text-cyan-200/75 truncate">
                    Pistes Bleue/Rouge/Noire, Slaloms, Tremplins & Descente
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-ski-summit"
                  onClick={() => onTeleport('ski-summit')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-cyan-300 text-slate-950 hover:bg-cyan-200 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Skier
                </button>
              </div>

              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 sm:col-span-2 ${
                  currentRoom.includes('Moto') || currentRoom.includes('Bosses')
                    ? 'bg-[#3d0e1e] border-rose-300'
                    : 'bg-[#260913] border-rose-400/45'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-rose-200 truncate">
                    Terrain de Ride Moto · Candy Moto Park
                  </div>
                  <div className="text-[11px] text-rose-200/75 truncate">
                    Bosses, tremplins de saut, anneaux aériens & figures moto
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="teleport-moto-park"
                  onClick={() => onTeleport('moto-park')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-rose-400 text-slate-950 hover:bg-rose-300 cursor-pointer shrink-0"
                >
                  <Navigation className="w-3 h-3" />
                  Rider
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {salons.map((salon) => {
                const discovered = visitedRooms.includes(salon.label);
                const isHere = currentRoom === salon.label;
                const roomBooths = BOOTHS.filter((b) => b.roomLabel === salon.label).length;

                return (
                  <div
                    key={salon.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      isHere
                        ? 'bg-[#460d1f] border-amber-300'
                        : 'bg-[#2f0814] border-amber-400/25'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-amber-100 truncate">{salon.label}</div>
                      <div className="text-[11px] text-rose-200/70 tabular-nums">
                        {roomBooths} jeu{roomBooths > 1 ? 'x' : ''}
                      </div>
                    </div>

                    {isHere ? (
                      <span className="text-[11px] font-bold text-amber-300 shrink-0">Ici</span>
                    ) : discovered ? (
                      <button
                        type="button"
                        data-testid={`teleport-${salon.id}`}
                        onClick={() => onTeleport(salon.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-amber-400 text-[#24060d] hover:bg-amber-300 cursor-pointer shrink-0"
                      >
                        <Navigation className="w-3 h-3" />
                        Y aller
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-200/45 shrink-0">
                        <Lock className="w-3 h-3" />
                        Inconnu
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
