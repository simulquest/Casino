import React, { useMemo } from 'react';
import { CITY_BUILDINGS, CITY_ROADS, GARAGE_BOUNDS } from '../game/cityLayout';
import { BOOTHS } from '../game/config';
import {
  MinimapSnapshot,
  cityWorldToMinimap,
  getMinimapRects,
  worldToMinimap,
} from '../game/minimap';

interface MinimapProps {
  snapshot: MinimapSnapshot;
  onOpenMap?: () => void;
}

const MAP_WIDTH = 152;
const MAP_HEIGHT = 172;
const MAP_PAD = 8;

export const Minimap: React.FC<MinimapProps> = ({ snapshot, onOpenMap }) => {
  const isOutdoors = snapshot.playerZ > 37;

  const rects = useMemo(() => getMinimapRects(MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);
  const boothPoints = useMemo(
    () =>
      BOOTHS.map((b) => ({
        id: b.id,
        color: b.accentCss,
        pt: worldToMinimap(b.x, b.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD),
      })),
    [],
  );

  const cityRoads = useMemo(
    () =>
      CITY_ROADS.map((r) => {
        const tl = cityWorldToMinimap(r.x - r.width * 0.5, r.z - r.depth * 0.5, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        const br = cityWorldToMinimap(r.x + r.width * 0.5, r.z + r.depth * 0.5, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        return { id: r.id, x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
      }),
    [],
  );

  const cityBuildings = useMemo(
    () =>
      CITY_BUILDINGS.map((b) => {
        const tl = cityWorldToMinimap(b.x - b.width * 0.5, b.z - b.depth * 0.5, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        const br = cityWorldToMinimap(b.x + b.width * 0.5, b.z + b.depth * 0.5, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        return {
          id: b.id,
          x: tl.x,
          y: tl.y,
          w: br.x - tl.x,
          h: br.y - tl.y,
          fill: `#${b.roofColor.toString(16).padStart(6, '0')}`,
        };
      }),
    [],
  );

  const casinoBlock = useMemo(() => {
    const tl = cityWorldToMinimap(-42, 28, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    const br = cityWorldToMinimap(42, 37, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
  }, []);

  const garageBlock = useMemo(() => {
    const tl = cityWorldToMinimap(GARAGE_BOUNDS.minX, GARAGE_BOUNDS.minZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    const br = cityWorldToMinimap(GARAGE_BOUNDS.maxX, GARAGE_BOUNDS.maxZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
  }, []);

  const fountainPt = useMemo(() => cityWorldToMinimap(0, 78, MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);
  const indoorExitPt = useMemo(() => worldToMinimap(0, 37, MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);

  const playerPt = isOutdoors
    ? cityWorldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD)
    : worldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
  // In SVG, +X is right and +Y is down (+Z in Three.js), while yaw=0 faces +Z (down)
  const deg = (snapshot.playerYaw * 180) / Math.PI;

  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenMap?.();
      }}
      aria-label="Ouvrir le Grand Plan et Téléportation (Tab)"
      data-testid="minimap-container"
      className="rounded-xl p-1.5 select-none pointer-events-auto cursor-pointer hover:border-amber-300 transition-colors text-left"
      style={{
        background: isOutdoors ? 'rgba(15, 23, 42, 0.90)' : 'rgba(20, 5, 10, 0.88)',
        border: '1.5px solid rgba(245, 196, 81, 0.55)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
      }}
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-1 text-[9px] font-bold uppercase tracking-[0.09em] text-amber-300/90">
        <span>Plan [Tab]</span>
        <span className="text-amber-200/75">{isOutdoors ? 'Candy City' : '10 Salons'}</span>
      </div>

      <svg
        data-testid="minimap"
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className={`block rounded-lg ${isOutdoors ? 'bg-[#172536]' : 'bg-[#100307]'}`}
      >
        {isOutdoors ? (
          <>
            {/* Roads */}
            {cityRoads.map((r) => (
              <rect key={r.id} x={r.x} y={r.y} width={r.w} height={r.h} fill="#262c3d" />
            ))}
            {/* Candy Casino North Facade */}
            <rect
              x={casinoBlock.x}
              y={casinoBlock.y}
              width={casinoBlock.w}
              height={casinoBlock.h}
              rx={2}
              fill="#521124"
              stroke="#f5c451"
              strokeWidth={1}
            />
            {/* City Landmarks */}
            {cityBuildings.map((b) => (
              <rect
                key={b.id}
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx={1.5}
                fill={b.fill}
                stroke="#e2e8f0"
                strokeOpacity={0.55}
                strokeWidth={0.7}
              />
            ))}
            {/* Walk-in Garage Candy Motors */}
            <rect
              x={garageBlock.x}
              y={garageBlock.y}
              width={garageBlock.w}
              height={garageBlock.h}
              rx={1.5}
              fill="#0c4a6e"
              stroke="#38bdf8"
              strokeWidth={1.1}
            />
            {/* Place Royale Fountain */}
            <circle cx={fountainPt.x} cy={fountainPt.y} r={3.2} fill="#38bdf8" stroke="#fde047" strokeWidth={0.9} />
            {/* Moving Traffic Dots */}
            {snapshot.cityCars?.map((car, idx) => {
              const pt = cityWorldToMinimap(car.x, car.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
              return (
                <circle
                  key={idx}
                  data-testid="minimap-car"
                  cx={pt.x}
                  cy={pt.y}
                  r={1.9}
                  fill="#fb923c"
                  stroke="#0f172a"
                  strokeWidth={0.5}
                />
              );
            })}
            {/* Player's Purchased Car Marker */}
            {snapshot.playerCarPos && (() => {
              const carPt = cityWorldToMinimap(snapshot.playerCarPos.x, snapshot.playerCarPos.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
              return (
                <circle
                  data-testid="minimap-player-car"
                  cx={carPt.x}
                  cy={carPt.y}
                  r={2.8}
                  fill="#34d399"
                  stroke="#052e16"
                  strokeWidth={0.8}
                />
              );
            })()}
          </>
        ) : (
          <>
            {/* Walkable Salons & Corridors */}
            {rects.map((r) => (
              <rect
                key={r.id}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx={r.isCorridor ? 1 : 2.5}
                fill={r.isCorridor ? '#521124' : '#3a0a18'}
                stroke="#f5c451"
                strokeOpacity={r.isCorridor ? 0.35 : 0.55}
                strokeWidth={0.9}
              />
            ))}

            {/* South Exit Marker toward Candy City */}
            <rect
              x={indoorExitPt.x - 4}
              y={indoorExitPt.y - 1.5}
              width={8}
              height={3}
              rx={1}
              fill="#38bdf8"
            />

            {/* 17 Arcade Booth Dots */}
            {boothPoints.map((b) => {
              const isNearest = snapshot.nearestBoothId === b.id;
              return (
                <g key={b.id}>
                  {isNearest && (
                    <circle
                      cx={b.pt.x}
                      cy={b.pt.y}
                      r={5.2}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth={1.2}
                    />
                  )}
                  <circle
                    cx={b.pt.x}
                    cy={b.pt.y}
                    r={isNearest ? 3.2 : 2.3}
                    fill={b.color}
                    stroke="#140409"
                    strokeWidth={0.6}
                  />
                </g>
              );
            })}

            {/* Roaming NPC Markers */}
            {snapshot.npcs.map((npc, idx) => {
              const pt = worldToMinimap(npc.x, npc.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
              return (
                <circle
                  key={idx}
                  data-testid="minimap-npc"
                  cx={pt.x}
                  cy={pt.y}
                  r={1.7}
                  fill="#f9a8d4"
                  opacity={0.9}
                />
              );
            })}
          </>
        )}

        {/* Oriented Golden Player Marker */}
        <g
          data-testid="minimap-player"
          transform={`translate(${playerPt.x.toFixed(1)}, ${playerPt.y.toFixed(1)}) rotate(${(-deg).toFixed(1)})`}
        >
          <circle r={5.4} fill="rgba(253, 224, 71, 0.25)" />
          <polygon points="0,5 -3.6,-3.5 0,-1.8 3.6,-3.5" fill="#fde047" stroke="#24060d" strokeWidth={0.7} />
        </g>
      </svg>
    </button>
  );
};
