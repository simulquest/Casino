import React, { useMemo } from 'react';
import { BOOTHS } from '../game/config';
import { MinimapSnapshot, getMinimapRects, worldToMinimap } from '../game/minimap';

interface MinimapProps {
  snapshot: MinimapSnapshot;
  onOpenMap?: () => void;
}

const MAP_WIDTH = 152;
const MAP_HEIGHT = 172;
const MAP_PAD = 8;

export const Minimap: React.FC<MinimapProps> = ({ snapshot, onOpenMap }) => {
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

  const playerPt = worldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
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
        background: 'rgba(20, 5, 10, 0.88)',
        border: '1.5px solid rgba(245, 196, 81, 0.55)',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.5)',
      }}
    >
      <div className="flex items-center justify-between gap-2 px-1 pb-1 text-[9px] font-bold uppercase tracking-[0.09em] text-amber-300/90">
        <span>Plan [Tab]</span>
        <span className="text-amber-200/70">10 Salons</span>
      </div>

      <svg
        data-testid="minimap"
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="block rounded-lg bg-[#100307]"
      >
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

        {/* 17 Arcade Booth Dots (Hidden chests remain secret!) */}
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
