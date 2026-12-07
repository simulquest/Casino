import React, { useMemo } from 'react';
import {
  AIRPORT_CONNECTOR_ZONE,
  ALL_HELIPADS,
  APRON_CENTRAL_RECT,
  APRON_RECT,
  CONTROL_TOWER,
  HANGAR_BUILDING,
  HANGAR_EAST_BUILDING,
  RUNWAY_EAST_RECT,
  RUNWAY_RECT,
  TERMINAL_BUILDING,
  isInAirportRegion,
} from '../game/airportLayout';
import {
  CITY_BUILDINGS,
  CITY_ROADS,
  GARAGE_BOUNDS,
  ICE_RINK_BOUNDS,
  isOutdoorCityCoord,
} from '../game/cityLayout';
import { BOOTHS } from '../game/config';
import { MEZZANINE_WALKABLE_ZONES } from '../game/mezzanineLayout';
import { BET_PAVILION, GRANDSTAND, TRACK_POINTS, isInCircuitRegion } from '../game/raceLayout';
import {
  MEZZANINE_MAP_BOUNDS,
  AIRPORT_MAP_BOUNDS,
  CIRCUIT_MAP_BOUNDS,
  MOTO_PARK_MAP_BOUNDS,
  SKI_MAP_BOUNDS,
  MinimapSnapshot,
  boundsToMinimapRect,
  boundsToWorldToMinimap,
  cityWorldToMinimap,
  getMinimapRects,
  worldToMinimap,
} from '../game/minimap';
import {
  MOTO_PARK_BOUNDS,
  MOTO_PARK_CONNECTOR_ZONE,
  MOTO_PARK_RAMPS,
  MOTO_PARK_RINGS,
  MOTO_WEST_ROLLERS,
  MOTO_WHOOPS_LANE,
  isInMotoParkRegion,
} from '../game/motoPark';
import { TRAIN_STATIONS, TRAIN_WAYPOINTS } from '../game/trainSystem';
import {
  SKI_CONNECTOR_ZONE,
  SKI_LIFT_BOTTOM,
  SKI_LIFT_TOP,
  SKI_RACE_FINISH_Z,
  SKI_RAMPS,
  SKI_SLALOM_GATES,
  SKI_SLOPE_BOUNDS,
  getSkiRunCenterX,
  isInSkiRegion,
} from '../game/skiPhysics';

interface MinimapProps {
  snapshot: MinimapSnapshot;
  onOpenMap?: () => void;
}

const MAP_WIDTH = 152;
const MAP_HEIGHT = 172;
const MAP_PAD = 8;

export const Minimap: React.FC<MinimapProps> = ({ snapshot, onOpenMap }) => {
  const mode: 'ski' | 'moto-park' | 'airport' | 'circuit' | 'mezzanine' | 'city' | 'palace' = (() => {
    if (isInSkiRegion(snapshot.playerX, snapshot.playerZ)) return 'ski';
    if (isInMotoParkRegion(snapshot.playerX, snapshot.playerZ)) return 'moto-park';
    if (isInAirportRegion(snapshot.playerX, snapshot.playerZ)) return 'airport';
    if (isInCircuitRegion(snapshot.playerX, snapshot.playerZ)) return 'circuit';
    if (snapshot.playerX > 39.4 && snapshot.playerZ <= 37) return 'mezzanine';
    if (isOutdoorCityCoord(snapshot.playerX, snapshot.playerZ)) return 'city';
    return 'palace';
  })();
  const isOutdoors = mode === 'city' || mode === 'circuit' || mode === 'airport' || mode === 'ski' || mode === 'moto-park';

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

  const iceRinkBlock = useMemo(() => {
    const tl = cityWorldToMinimap(ICE_RINK_BOUNDS.minX, ICE_RINK_BOUNDS.minZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    const br = cityWorldToMinimap(ICE_RINK_BOUNDS.maxX, ICE_RINK_BOUNDS.maxZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
    return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y };
  }, []);

  const fountainPt = useMemo(() => cityWorldToMinimap(0, 78, MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);
  const marketTreePt = useMemo(() => cityWorldToMinimap(-111, 78, MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);
  const indoorExitPt = useMemo(() => worldToMinimap(0, 37, MAP_WIDTH, MAP_HEIGHT, MAP_PAD), []);
  const trainTrackPolygon = useMemo(
    () =>
      TRAIN_WAYPOINTS.map((p) => {
        const pt = cityWorldToMinimap(p.x, p.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' '),
    [],
  );
  const trainStationPts = useMemo(
    () =>
      TRAIN_STATIONS.map((s) => ({
        id: s.id,
        pt: cityWorldToMinimap(s.x, s.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD),
      })),
    [],
  );

  // --- Données du Circuit Vitesse Bonbon ---
  const circuitTrackPolygon = useMemo(
    () =>
      TRACK_POINTS.map((p) => {
        const pt = boundsToWorldToMinimap(p.x, p.z, CIRCUIT_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' '),
    [],
  );
  const circuitPavilion = useMemo(
    () =>
      boundsToMinimapRect(
        BET_PAVILION.minX,
        BET_PAVILION.minZ,
        BET_PAVILION.maxX,
        BET_PAVILION.maxZ,
        CIRCUIT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const circuitGrandstand = useMemo(
    () =>
      boundsToMinimapRect(
        GRANDSTAND.x - GRANDSTAND.halfW,
        GRANDSTAND.z - GRANDSTAND.halfD,
        GRANDSTAND.x + GRANDSTAND.halfW,
        GRANDSTAND.z + GRANDSTAND.halfD,
        CIRCUIT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const circuitProject = (x: number, z: number) =>
    boundsToWorldToMinimap(x, z, CIRCUIT_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);

  // --- Données de l'étage Mezzanine ---
  const mezzRects = useMemo(
    () =>
      MEZZANINE_WALKABLE_ZONES.map((zone) => ({
        id: zone.id,
        label: zone.label,
        ...boundsToMinimapRect(zone.minX, zone.minZ, zone.maxX, zone.maxZ, MEZZANINE_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD),
        isCorridor: zone.id === 'mezz-corridor' || zone.id === 'mezz-stairs',
      })),
    [],
  );
  const mezzBooths = useMemo(
    () =>
      BOOTHS.filter((b) => b.x > 39.4 && b.z <= 37).map((b) => ({
        id: b.id,
        color: b.accentCss,
        pt: boundsToWorldToMinimap(b.x, b.z, MEZZANINE_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD),
      })),
    [],
  );
  const mezzProject = (x: number, z: number) =>
    boundsToWorldToMinimap(x, z, MEZZANINE_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);

  const airportProject = (x: number, z: number) =>
    boundsToWorldToMinimap(x, z, AIRPORT_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
  const airportRunway = useMemo(
    () =>
      boundsToMinimapRect(
        RUNWAY_RECT.minX,
        RUNWAY_RECT.minZ,
        RUNWAY_RECT.maxX,
        RUNWAY_RECT.maxZ,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportRunwayEast = useMemo(
    () =>
      boundsToMinimapRect(
        RUNWAY_EAST_RECT.minX,
        RUNWAY_EAST_RECT.minZ,
        RUNWAY_EAST_RECT.maxX,
        RUNWAY_EAST_RECT.maxZ,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportApron = useMemo(
    () =>
      boundsToMinimapRect(
        APRON_RECT.minX,
        APRON_RECT.minZ,
        APRON_RECT.maxX,
        APRON_RECT.maxZ,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportCentralApron = useMemo(
    () =>
      boundsToMinimapRect(
        APRON_CENTRAL_RECT.minX,
        APRON_CENTRAL_RECT.minZ,
        APRON_CENTRAL_RECT.maxX,
        APRON_CENTRAL_RECT.maxZ,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportConnector = useMemo(
    () =>
      boundsToMinimapRect(
        AIRPORT_CONNECTOR_ZONE.minX,
        AIRPORT_CONNECTOR_ZONE.minZ,
        AIRPORT_CONNECTOR_ZONE.maxX,
        AIRPORT_CONNECTOR_ZONE.maxZ,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportHangar = useMemo(
    () =>
      boundsToMinimapRect(
        HANGAR_BUILDING.x - HANGAR_BUILDING.halfW,
        HANGAR_BUILDING.z - HANGAR_BUILDING.halfD,
        HANGAR_BUILDING.x + HANGAR_BUILDING.halfW,
        HANGAR_BUILDING.z + HANGAR_BUILDING.halfD,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportHangarEast = useMemo(
    () =>
      boundsToMinimapRect(
        HANGAR_EAST_BUILDING.x - HANGAR_EAST_BUILDING.halfW,
        HANGAR_EAST_BUILDING.z - HANGAR_EAST_BUILDING.halfD,
        HANGAR_EAST_BUILDING.x + HANGAR_EAST_BUILDING.halfW,
        HANGAR_EAST_BUILDING.z + HANGAR_EAST_BUILDING.halfD,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportTerminal = useMemo(
    () =>
      boundsToMinimapRect(
        TERMINAL_BUILDING.x - TERMINAL_BUILDING.halfW,
        TERMINAL_BUILDING.z - TERMINAL_BUILDING.halfD,
        TERMINAL_BUILDING.x + TERMINAL_BUILDING.halfW,
        TERMINAL_BUILDING.z + TERMINAL_BUILDING.halfD,
        AIRPORT_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const airportTowerPt = useMemo(() => airportProject(CONTROL_TOWER.x, CONTROL_TOWER.z), []);
  const airportHelipadPts = useMemo(
    () => ALL_HELIPADS.map((hp) => ({ id: hp.id, pt: airportProject(hp.x, hp.z) })),
    [],
  );

  const skiProject = (x: number, z: number) =>
    boundsToWorldToMinimap(x, z, SKI_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
  const skiSlopeRect = useMemo(
    () =>
      boundsToMinimapRect(
        SKI_SLOPE_BOUNDS.minX,
        SKI_SLOPE_BOUNDS.minZ,
        SKI_SLOPE_BOUNDS.maxX,
        SKI_SLOPE_BOUNDS.maxZ,
        SKI_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const skiConnectorRect = useMemo(
    () =>
      boundsToMinimapRect(
        SKI_CONNECTOR_ZONE.minX,
        SKI_CONNECTOR_ZONE.minZ,
        SKI_CONNECTOR_ZONE.maxX,
        SKI_CONNECTOR_ZONE.maxZ,
        SKI_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const skiLiftBotPt = useMemo(() => skiProject(SKI_LIFT_BOTTOM.x, SKI_LIFT_BOTTOM.z), []);
  const skiLiftTopPt = useMemo(() => skiProject(SKI_LIFT_TOP.x, SKI_LIFT_TOP.z), []);
  const skiRunLines = useMemo(() => {
    const buildPath = (runId: 'noire' | 'rouge' | 'bleue') => {
      const pts: string[] = [];
      for (let z = SKI_SLOPE_BOUNDS.summitEndZ; z <= SKI_SLOPE_BOUNDS.baseStartZ; z += 18) {
        const pt = skiProject(getSkiRunCenterX(runId, z), z);
        pts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      }
      return pts.join(' ');
    };
    return {
      noire: buildPath('noire'),
      rouge: buildPath('rouge'),
      bleue: buildPath('bleue'),
    };
  }, []);
  const skiFinishLine = useMemo(() => {
    const l = skiProject(-274, SKI_RACE_FINISH_Z);
    const r = skiProject(-234, SKI_RACE_FINISH_Z);
    return { x1: l.x, y1: l.y, x2: r.x, y2: r.y };
  }, []);

  const motoProject = (x: number, z: number) =>
    boundsToWorldToMinimap(x, z, MOTO_PARK_MAP_BOUNDS, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
  const motoArenaRect = useMemo(
    () =>
      boundsToMinimapRect(
        MOTO_PARK_BOUNDS.minX,
        MOTO_PARK_BOUNDS.minZ,
        MOTO_PARK_BOUNDS.maxX,
        MOTO_PARK_BOUNDS.maxZ,
        MOTO_PARK_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const motoConnectorRect = useMemo(
    () =>
      boundsToMinimapRect(
        MOTO_PARK_CONNECTOR_ZONE.minX,
        MOTO_PARK_CONNECTOR_ZONE.minZ,
        MOTO_PARK_CONNECTOR_ZONE.maxX,
        MOTO_PARK_CONNECTOR_ZONE.maxZ,
        MOTO_PARK_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const motoWhoopsRect = useMemo(
    () =>
      boundsToMinimapRect(
        MOTO_WHOOPS_LANE.minX,
        MOTO_WHOOPS_LANE.minZ,
        MOTO_WHOOPS_LANE.maxX,
        MOTO_WHOOPS_LANE.maxZ,
        MOTO_PARK_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );
  const motoRollersRect = useMemo(
    () =>
      boundsToMinimapRect(
        MOTO_WEST_ROLLERS.minX,
        MOTO_WEST_ROLLERS.minZ,
        MOTO_WEST_ROLLERS.maxX,
        MOTO_WEST_ROLLERS.maxZ,
        MOTO_PARK_MAP_BOUNDS,
        MAP_WIDTH,
        MAP_HEIGHT,
        MAP_PAD,
      ),
    [],
  );

  const playerPt = (() => {
    if (mode === 'ski') return skiProject(snapshot.playerX, snapshot.playerZ);
    if (mode === 'moto-park') return motoProject(snapshot.playerX, snapshot.playerZ);
    if (mode === 'airport') return airportProject(snapshot.playerX, snapshot.playerZ);
    if (mode === 'circuit') return circuitProject(snapshot.playerX, snapshot.playerZ);
    if (mode === 'mezzanine') return mezzProject(snapshot.playerX, snapshot.playerZ);
    return isOutdoors
      ? cityWorldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD)
      : worldToMinimap(snapshot.playerX, snapshot.playerZ, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
  })();
  // In SVG, +X is right and +Y is down (+Z in Three.js), while yaw=0 faces +Z (down)
  const deg = (snapshot.playerYaw * 180) / Math.PI;

  const modeLabel =
    mode === 'ski'
      ? 'Mont Bonbon'
      : mode === 'moto-park'
        ? 'Moto Park'
        : mode === 'airport'
          ? 'Aérodrome'
          : mode === 'circuit'
            ? 'Circuit'
            : mode === 'mezzanine'
              ? 'Étage'
              : isOutdoors
                ? 'Candy City'
                : '10 Salons';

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
        <span className="text-amber-200/75">{modeLabel}</span>
      </div>

      <svg
        data-testid="minimap"
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className={`block rounded-lg ${mode === 'ski' ? 'bg-[#0f243b]' : mode === 'moto-park' ? 'bg-[#21110b]' : mode === 'airport' ? 'bg-[#0e202b]' : mode === 'circuit' ? 'bg-[#1a1006]' : mode === 'mezzanine' ? 'bg-[#101828]' : isOutdoors ? 'bg-[#172536]' : 'bg-[#100307]'}`}
      >
        {mode === 'moto-park' && (
          <>
            <rect x={motoConnectorRect.x} y={motoConnectorRect.y} width={motoConnectorRect.w} height={motoConnectorRect.h} fill="#334155" />
            <rect x={motoArenaRect.x} y={motoArenaRect.y} width={motoArenaRect.w} height={motoArenaRect.h} rx={4} fill="#5c351e" stroke="#fbbf24" strokeOpacity={0.55} strokeWidth={1.1} />
            <rect x={motoWhoopsRect.x} y={motoWhoopsRect.y} width={motoWhoopsRect.w} height={motoWhoopsRect.h} rx={2} fill="#b45309" stroke="#fde047" strokeWidth={0.7} />
            <rect x={motoRollersRect.x} y={motoRollersRect.y} width={motoRollersRect.w} height={motoRollersRect.h} rx={2} fill="#b45309" stroke="#fde047" strokeWidth={0.7} />
            {MOTO_PARK_RAMPS.map((r) => {
              const rect = boundsToMinimapRect(
                r.x - r.halfW,
                Math.min(r.zStart, r.zEnd),
                r.x + r.halfW,
                Math.max(r.zStart, r.zEnd),
                MOTO_PARK_MAP_BOUNDS,
                MAP_WIDTH,
                MAP_HEIGHT,
                MAP_PAD,
              );
              return (
                <rect
                  key={r.id}
                  x={rect.x}
                  y={rect.y}
                  width={Math.max(3, rect.w)}
                  height={Math.max(3, rect.h)}
                  rx={1.5}
                  fill={`#${r.accentHex.toString(16).padStart(6, '0')}`}
                  stroke="#fffbeb"
                  strokeWidth={0.7}
                />
              );
            })}
            {MOTO_PARK_RINGS.map((ring) => {
              const rp = motoProject(ring.x, ring.z);
              return <circle key={ring.id} cx={rp.x} cy={rp.y} r={2.6} fill="none" stroke="#fde047" strokeWidth={1.2} />;
            })}
            {snapshot.playerCarPos && (() => {
              const cp = motoProject(snapshot.playerCarPos.x, snapshot.playerCarPos.z);
              return <circle cx={cp.x} cy={cp.y} r={3.0} fill="#34d399" stroke="#052e16" strokeWidth={0.8} />;
            })()}
          </>
        )}
        {mode === 'ski' && (
          <>
            <rect x={skiConnectorRect.x} y={skiConnectorRect.y} width={skiConnectorRect.w} height={skiConnectorRect.h} fill="#334155" />
            <rect x={skiSlopeRect.x} y={skiSlopeRect.y} width={skiSlopeRect.w} height={skiSlopeRect.h} rx={3} fill="#e2e8f0" fillOpacity={0.18} stroke="#bae6fd" strokeWidth={1} />
            <polyline points={skiRunLines.noire} fill="none" stroke="#64748b" strokeWidth={6} strokeOpacity={0.65} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={skiRunLines.rouge} fill="none" stroke="#f43f5e" strokeWidth={7} strokeOpacity={0.45} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={skiRunLines.bleue} fill="none" stroke="#38bdf8" strokeWidth={6} strokeOpacity={0.5} strokeLinecap="round" strokeLinejoin="round" />
            <line
              x1={skiFinishLine.x1}
              y1={skiFinishLine.y1}
              x2={skiFinishLine.x2}
              y2={skiFinishLine.y2}
              stroke="#fbbf24"
              strokeWidth={2}
              strokeDasharray="2 1.5"
            />
            <line
              x1={skiLiftBotPt.x}
              y1={skiLiftBotPt.y}
              x2={skiLiftTopPt.x}
              y2={skiLiftTopPt.y}
              stroke="#fbbf24"
              strokeWidth={1.3}
              strokeDasharray="3 2"
            />
            <circle cx={skiLiftBotPt.x} cy={skiLiftBotPt.y} r={3} fill="#fbbf24" />
            <circle cx={skiLiftTopPt.x} cy={skiLiftTopPt.y} r={3} fill="#38bdf8" />
            {SKI_RAMPS.map((r) => {
              const rect = boundsToMinimapRect(
                r.x - r.halfW,
                r.zStart,
                r.x + r.halfW,
                r.zEnd,
                SKI_MAP_BOUNDS,
                MAP_WIDTH,
                MAP_HEIGHT,
                MAP_PAD,
              );
              return <rect key={r.id} x={rect.x} y={rect.y} width={Math.max(2.5, rect.w)} height={Math.max(2.5, rect.h)} rx={1} fill="#38bdf8" stroke="#facc15" strokeWidth={0.7} />;
            })}
            {SKI_SLALOM_GATES.map((g) => {
              const pt = skiProject(g.x, g.z);
              return <circle key={g.id} cx={pt.x} cy={pt.y} r={1.6} fill={g.color === 'red' ? '#f43f5e' : '#38bdf8'} />;
            })}
            {snapshot.skiNextCheckpoint && (() => {
              const cp = skiProject(snapshot.skiNextCheckpoint!.x, snapshot.skiNextCheckpoint!.z);
              return (
                <circle cx={cp.x} cy={cp.y} r={4.2} fill="none" stroke="#fde047" strokeWidth={1.5} strokeDasharray="2.5 1.5">
                  <animate attributeName="r" values="3.2;5.2;3.2" dur="1.3s" repeatCount="indefinite" />
                </circle>
              );
            })()}
            {snapshot.skiRacers?.map((sr, idx) => {
              const pt = skiProject(sr.x, sr.z);
              return <circle key={`skier-${idx}`} cx={pt.x} cy={pt.y} r={2.2} fill={sr.color ?? '#fb7185'} stroke="#0f172a" strokeWidth={0.6} />;
            })}
          </>
        )}
        {mode === 'airport' && (
          <>
            <rect x={airportConnector.x} y={airportConnector.y} width={airportConnector.w} height={airportConnector.h} fill="#262c3d" />
            <rect x={airportApron.x} y={airportApron.y} width={airportApron.w} height={airportApron.h} rx={2} fill="#334155" />
            <rect x={airportCentralApron.x} y={airportCentralApron.y} width={airportCentralApron.w} height={airportCentralApron.h} rx={2} fill="#334155" />
            <rect x={airportRunway.x} y={airportRunway.y} width={airportRunway.w} height={airportRunway.h} rx={2} fill="#1e293b" stroke="#f8fafc" strokeOpacity={0.45} strokeWidth={0.9} />
            <line
              x1={airportRunway.x + airportRunway.w * 0.5}
              y1={airportRunway.y + 4}
              x2={airportRunway.x + airportRunway.w * 0.5}
              y2={airportRunway.y + airportRunway.h - 4}
              stroke="#f8fafc"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            <rect x={airportRunwayEast.x} y={airportRunwayEast.y} width={airportRunwayEast.w} height={airportRunwayEast.h} rx={2} fill="#1e293b" stroke="#f8fafc" strokeOpacity={0.45} strokeWidth={0.9} />
            <line
              x1={airportRunwayEast.x + airportRunwayEast.w * 0.5}
              y1={airportRunwayEast.y + 4}
              x2={airportRunwayEast.x + airportRunwayEast.w * 0.5}
              y2={airportRunwayEast.y + airportRunwayEast.h - 4}
              stroke="#f8fafc"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
            {airportHelipadPts.map((hp) => (
              <g key={hp.id}>
                <circle cx={hp.pt.x} cy={hp.pt.y} r={5.4} fill="#1e293b" stroke={hp.id === 'H3' ? '#f59e0b' : '#38bdf8'} strokeWidth={0.9} />
                <text x={hp.pt.x} y={hp.pt.y + 2.5} textAnchor="middle" fontSize="6.5" fontWeight="bold" fill="#facc15">
                  H
                </text>
              </g>
            ))}
            <rect x={airportHangar.x} y={airportHangar.y} width={airportHangar.w} height={airportHangar.h} rx={1.5} fill="#9f1239" stroke="#f8fafc" strokeWidth={0.7} />
            <rect x={airportHangarEast.x} y={airportHangarEast.y} width={airportHangarEast.w} height={airportHangarEast.h} rx={1.5} fill="#0369a1" stroke="#f8fafc" strokeWidth={0.7} />
            <rect x={airportTerminal.x} y={airportTerminal.y} width={airportTerminal.w} height={airportTerminal.h} rx={1.5} fill="#312e81" stroke="#fde047" strokeWidth={0.8} />
            <circle cx={airportTowerPt.x} cy={airportTowerPt.y} r={3.6} fill="#f59e0b" stroke="#0f172a" strokeWidth={0.9} />
            {snapshot.aircraft?.map((ac, idx) => {
              const pt = airportProject(ac.x, ac.z);
              return (
                <circle
                  key={ac.id ?? `${ac.kind}-${idx}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={ac.isAi ? 2.8 : 3.2}
                  fill={ac.isAi ? '#fbbf24' : ac.kind === 'plane' ? '#f43f5e' : '#38bdf8'}
                  stroke="#f8fafc"
                  strokeWidth={0.8}
                />
              );
            })}
          </>
        )}

        {mode === 'circuit' && (
          <>
            {/* Piste octogonale */}
            <polygon
              data-testid="minimap-circuit-track"
              points={circuitTrackPolygon}
              fill="none"
              stroke="#3f4657"
              strokeWidth={7}
              strokeLinejoin="round"
            />
            <polygon points={circuitTrackPolygon} fill="none" stroke="#f8fafc" strokeOpacity={0.35} strokeWidth={0.7} strokeDasharray="3 3" strokeLinejoin="round" />
            {/* Tribune & Pavillon des Paris */}
            <rect x={circuitGrandstand.x} y={circuitGrandstand.y} width={circuitGrandstand.w} height={circuitGrandstand.h} rx={1.5} fill="#155e75" stroke="#22d3ee" strokeWidth={0.8} />
            <rect x={circuitPavilion.x} y={circuitPavilion.y} width={circuitPavilion.w} height={circuitPavilion.h} rx={1.5} fill="#7c2d12" stroke="#fb923c" strokeWidth={1} />
            {/* Voitures IA */}
            {snapshot.racers?.map((r, idx) => {
              const pt = circuitProject(r.x, r.z);
              return <circle key={`racer-${idx}`} cx={pt.x} cy={pt.y} r={2.4} fill="#fb7185" stroke="#1a0a06" strokeWidth={0.6} />;
            })}
            {/* Porte suivante (pulsée) */}
            {snapshot.nextGate && (() => {
              const gp = circuitProject(snapshot.nextGate!.x, snapshot.nextGate!.z);
              return (
                <circle data-testid="minimap-next-gate" cx={gp.x} cy={gp.y} r={4.4} fill="none" stroke="#fbbf24" strokeWidth={1.6} strokeDasharray="2.5 1.5">
                  <animate attributeName="r" values="3.2;5.2;3.2" dur="1.4s" repeatCount="indefinite" />
                </circle>
              );
            })()}
            {/* Voiture du joueur */}
            {snapshot.playerCarPos && (() => {
              const carPt = circuitProject(snapshot.playerCarPos!.x, snapshot.playerCarPos!.z);
              return <circle data-testid="minimap-player-car" cx={carPt.x} cy={carPt.y} r={3.2} fill="#34d399" stroke="#052e16" strokeWidth={0.8} />;
            })()}
          </>
        )}

        {mode === 'mezzanine' && (
          <>
            {mezzRects.map((r) => (
              <rect
                key={r.id}
                x={r.x}
                y={r.y}
                width={r.w}
                height={r.h}
                rx={r.isCorridor ? 1.5 : 3}
                fill={r.isCorridor ? '#1e3a5f' : '#3b0d22'}
                stroke="#f5c451"
                strokeOpacity={0.55}
                strokeWidth={0.9}
              />
            ))}
            {mezzBooths.map((b) => (
              <circle
                key={b.id}
                cx={b.pt.x}
                cy={b.pt.y}
                r={snapshot.nearestBoothId === b.id ? 4 : 2.6}
                fill={b.color}
                stroke="#140409"
                strokeWidth={0.7}
              />
            ))}
            {snapshot.npcs
              .filter((n) => n.x > 39.4)
              .map((npc, idx) => {
                const pt = mezzProject(npc.x, npc.z);
                return <circle key={`mnpc-${idx}`} cx={pt.x} cy={pt.y} r={1.9} fill="#f9a8d4" opacity={0.9} />;
              })}
          </>
        )}

        {mode === 'city' && (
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
            {/* Grande Patinoire de Noël */}
            <rect
              x={iceRinkBlock.x}
              y={iceRinkBlock.y}
              width={iceRinkBlock.w}
              height={iceRinkBlock.h}
              rx={1.8}
              fill="#0284c7"
              stroke="#bae6fd"
              strokeWidth={0.9}
            />
            {/* Place Royale Fountain & Marché de Noël Grand Tree */}
            <circle cx={fountainPt.x} cy={fountainPt.y} r={3.0} fill="#38bdf8" stroke="#fde047" strokeWidth={0.9} />
            <circle cx={marketTreePt.x} cy={marketTreePt.y} r={2.8} fill="#15803d" stroke="#fde047" strokeWidth={0.9} />
            {/* Candy Express Rail Loop & 5 Stations */}
            <polygon
              data-testid="minimap-train-track"
              points={trainTrackPolygon}
              fill="none"
              stroke="#fbbf24"
              strokeOpacity={0.65}
              strokeWidth={1.1}
              strokeDasharray="2.5 2"
            />
            {trainStationPts.map((st) => (
              <rect
                key={st.id}
                x={st.pt.x - 1.8}
                y={st.pt.y - 1.8}
                width={3.6}
                height={3.6}
                rx={0.7}
                fill="#f43f5e"
                stroke="#fde047"
                strokeWidth={0.6}
              />
            ))}
            {snapshot.trainPos && (() => {
              const tp = cityWorldToMinimap(snapshot.trainPos.x, snapshot.trainPos.z, MAP_WIDTH, MAP_HEIGHT, MAP_PAD);
              return (
                <circle
                  data-testid="minimap-train"
                  cx={tp.x}
                  cy={tp.y}
                  r={3.2}
                  fill="#f43f5e"
                  stroke="#ffffff"
                  strokeWidth={1.0}
                />
              );
            })()}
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
        )}

        {mode === 'palace' && (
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

            {/* Arcade Booth Dots */}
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
