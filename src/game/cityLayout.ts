import { ObstacleBox, WalkableZone } from './config';
import { shopObstacles } from './shop';

export interface CityRoadSegment {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  orientation: 'ew' | 'ns';
}

export type BuildingStyle =
  | 'hotel'
  | 'bakery'
  | 'bank'
  | 'cinema'
  | 'clocktower'
  | 'townhouse'
  | 'chalet'
  | 'toyshop';

export interface CityBuildingConfig {
  id: string;
  name: string;
  style: BuildingStyle;
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY: number;
  wallColor: number;
  roofColor: number;
  accentColor: number;
}

export interface CityTreeConfig {
  x: number;
  z: number;
  scale: number;
  tint: number;
}

export interface CityLampConfig {
  x: number;
  z: number;
}

export interface CityBenchConfig {
  x: number;
  z: number;
  rotationY: number;
}

export interface ChristmasMarketStallConfig {
  id: string;
  x: number;
  z: number;
  rotationY: number;
  awningColor: number;
}

export const CITY_PORTAL_ZONE: WalkableZone = {
  id: 'casino-portal',
  label: 'Porte du Casino',
  minX: -4.0,
  maxX: 4.0,
  minZ: 35.8,
  maxZ: 38.2,
};

export const CITY_MAIN_ZONE: WalkableZone = {
  id: 'city-plaza',
  label: 'Quartier Candy City',
  minX: -74,
  maxX: 74,
  minZ: 37.2,
  maxZ: 124,
};

export const CITY_WEST_ZONE: WalkableZone = {
  id: 'city-west',
  label: 'Faubourg Polaire · Ouest',
  minX: -146,
  maxX: -73,
  minZ: 4.0,
  maxZ: 124,
};

export const CITY_NW_ZONE: WalkableZone = {
  id: 'city-nw',
  label: 'Esplanade Nord-Ouest',
  minX: -74,
  maxX: -44.2,
  minZ: 4.0,
  maxZ: 38.5,
};

export const CITY_SW_ZONE: WalkableZone = {
  id: 'city-sw',
  label: 'Quartier de la Patinoire',
  minX: -146,
  maxX: -53.2,
  minZ: 123.0,
  maxZ: 168.0,
};

export const CITY_SE_ZONE: WalkableZone = {
  id: 'city-se',
  label: 'Promenade des Aviateurs',
  minX: 53.2,
  maxX: 83.2,
  minZ: 105.2,
  maxZ: 162.0,
};

export const CITY_DRIVABLE_ZONES: WalkableZone[] = [
  CITY_MAIN_ZONE,
  CITY_WEST_ZONE,
  CITY_NW_ZONE,
  CITY_SW_ZONE,
  CITY_SE_ZONE,
];

export const CITY_WALKABLE_ZONES: WalkableZone[] = [CITY_PORTAL_ZONE, ...CITY_DRIVABLE_ZONES];

export function isOutdoorCityCoord(x: number, z: number): boolean {
  return z > 37.0 || x < -44.0;
}

/**
 * Expanded Candy City grid (10.4m wide asphalt roads, zero overlap with Casino/Circuit/Airport):
 * - 4 East-West boulevards: z = 16 (NW-West), z = 56 & 100 (full width x in [-131.2, 71.2]), z = 148 (SW)
 * - 6 North-South avenues: x = -126, -96, -66 (z in [10.8, 153.2]), x = -36 & 36 (z in [50.8, 105.2]), x = 66 (z in [50.8, 152.0])
 */
export const CITY_ROADS: CityRoadSegment[] = [
  { id: 'road-blvd-nw', x: -96, z: 16, width: 70.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-blvd-north', x: -30, z: 56, width: 202.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-blvd-south', x: -30, z: 100, width: 202.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-blvd-sw', x: -96, z: 148, width: 70.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-ns-polaire', x: -126, z: 82, width: 10.4, depth: 142.4, orientation: 'ns' },
  { id: 'road-ns-flocons', x: -96, z: 82, width: 10.4, depth: 142.4, orientation: 'ns' },
  { id: 'road-ns-far-west', x: -66, z: 82, width: 10.4, depth: 142.4, orientation: 'ns' },
  { id: 'road-ns-west', x: -36, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
  { id: 'road-ns-east', x: 36, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
  { id: 'road-ns-far-east', x: 66, z: 101.4, width: 10.4, depth: 101.2, orientation: 'ns' },
];

export interface CityCrosswalkConfig {
  x: number;
  z: number;
  /** true = pedestrians cross East-West across an N-S road; false = pedestrians cross North-South across an E-W road */
  alongX: boolean;
}

export const CITY_CROSSWALKS: CityCrosswalkConfig[] = [
  // East-West boulevards (alongX = false)
  { x: 0, z: 56, alongX: false },
  { x: 0, z: 100, alongX: false },
  { x: -24, z: 56, alongX: false },
  { x: 24, z: 56, alongX: false },
  { x: -24, z: 100, alongX: false },
  { x: 24, z: 100, alongX: false },
  { x: -81, z: 16, alongX: false },
  { x: -111, z: 16, alongX: false },
  { x: -81, z: 56, alongX: false },
  { x: -111, z: 56, alongX: false },
  { x: -81, z: 100, alongX: false },
  { x: -111, z: 100, alongX: false },
  { x: -81, z: 148, alongX: false },
  { x: -111, z: 148, alongX: false },
  // North-South avenues (alongX = true)
  { x: -36, z: 65, alongX: true },
  { x: 36, z: 65, alongX: true },
  { x: -36, z: 91, alongX: true },
  { x: 36, z: 91, alongX: true },
  { x: -66, z: 78, alongX: true },
  { x: -96, z: 36, alongX: true },
  { x: -96, z: 78, alongX: true },
  { x: -96, z: 124, alongX: true },
  { x: -126, z: 78, alongX: true },
  { x: 66, z: 128, alongX: true },
];

export const GARAGE_BOUNDS = {
  centerX: 54,
  centerZ: 43.4,
  minX: 46,
  maxX: 62,
  minZ: 38.2,
  maxZ: 48.6,
  doorMinX: 50,
  doorMaxX: 58,
  spawnX: 54,
  spawnZ: 53.2,
};

export const GARAGE_INTERACT_SPOT = {
  x: 54,
  z: 44.5,
  radius: 5.2,
};

export const ICE_RINK_BOUNDS = {
  centerX: -111,
  centerZ: 124,
  minX: -118,
  maxX: -104,
  minZ: 112,
  maxZ: 136,
};

export const CHRISTMAS_MARKET_STALLS: ChristmasMarketStallConfig[] = [
  { id: 'stall-nw', x: -117.0, z: 74.8, rotationY: Math.PI / 2, awningColor: 0xdc2626 },
  { id: 'stall-sw', x: -117.0, z: 81.2, rotationY: Math.PI / 2, awningColor: 0x15803d },
  { id: 'stall-ne', x: -105.0, z: 74.8, rotationY: -Math.PI / 2, awningColor: 0x15803d },
  { id: 'stall-se', x: -105.0, z: 81.2, rotationY: -Math.PI / 2, awningColor: 0xdc2626 },
];

export const CITY_BUILDINGS: CityBuildingConfig[] = [
  // North-West outer shop (flanking Casino Parvis; North-East lot hosts walk-in Garage Candy Motors!)
  {
    id: 'bld-nw-shop',
    name: 'Confiserie Étoile',
    style: 'townhouse',
    x: -54,
    z: 43.5,
    width: 11,
    depth: 8.5,
    height: 7.5,
    rotationY: 0,
    wallColor: 0xfde68a,
    roofColor: 0x9f1239,
    accentColor: 0xfbbf24,
  },

  // Central Plaza Block (x in [-29, 29], z in [63, 93]) — open center for Place de la Fontaine!
  {
    id: 'bld-bakery',
    name: 'Pâtisserie Royale',
    style: 'bakery',
    x: -22.5,
    z: 78,
    width: 10,
    depth: 13,
    height: 8.5,
    rotationY: Math.PI / 2,
    wallColor: 0xfef3c7,
    roofColor: 0xbe123c,
    accentColor: 0xfb7185,
  },
  {
    id: 'bld-cinema',
    name: 'Cinéma Palace',
    style: 'cinema',
    x: 22.5,
    z: 78,
    width: 10,
    depth: 13,
    height: 10.5,
    rotationY: -Math.PI / 2,
    wallColor: 0x312e81,
    roofColor: 0x1e1b4b,
    accentColor: 0xfbbf24,
  },

  // Inner West Block (x in [-59, -43], z in [63, 93])
  {
    id: 'bld-hotel',
    name: 'Grand Hôtel Caramel',
    style: 'hotel',
    x: -51,
    z: 70.5,
    width: 12,
    depth: 11,
    height: 14.5,
    rotationY: Math.PI / 2,
    wallColor: 0xf5d0fe,
    roofColor: 0x701a75,
    accentColor: 0xfacc15,
  },
  {
    id: 'bld-town-w2',
    name: 'Boutique Lavande',
    style: 'townhouse',
    x: -51,
    z: 86,
    width: 11.5,
    depth: 10,
    height: 8.2,
    rotationY: Math.PI / 2,
    wallColor: 0xddd6fe,
    roofColor: 0x4c1d95,
    accentColor: 0xf472b6,
  },

  // East Block (x in [43, 59], z in [63, 93])
  {
    id: 'bld-bank',
    name: 'Banque des Bonbons',
    style: 'bank',
    x: 51,
    z: 70.5,
    width: 12,
    depth: 11,
    height: 11.2,
    rotationY: -Math.PI / 2,
    wallColor: 0xf1f5f9,
    roofColor: 0x1e3a8a,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-town-e2',
    name: 'Galerie Topaze',
    style: 'townhouse',
    x: 51,
    z: 86,
    width: 11.5,
    depth: 10,
    height: 8.8,
    rotationY: -Math.PI / 2,
    wallColor: 0xfed7aa,
    roofColor: 0x9a3412,
    accentColor: 0x38bdf8,
  },

  // South Boulevard Frontage (z in [109, 121], facing north toward z = 100)
  {
    id: 'bld-clocktower',
    name: "Tour de l'Horloge",
    style: 'clocktower',
    x: 0,
    z: 114.5,
    width: 8,
    depth: 8,
    height: 18.5,
    rotationY: Math.PI,
    wallColor: 0xfef3c7,
    roofColor: 0x881337,
    accentColor: 0xfde047,
  },
  {
    id: 'bld-south-w1',
    name: 'Librairie Menthe',
    style: 'townhouse',
    x: -18,
    z: 114,
    width: 11,
    depth: 9,
    height: 8.5,
    rotationY: Math.PI,
    wallColor: 0xbae6fd,
    roofColor: 0x0369a1,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-south-e1',
    name: 'Boulangerie Dorée',
    style: 'bakery',
    x: 18,
    z: 114,
    width: 11,
    depth: 9,
    height: 8.5,
    rotationY: Math.PI,
    wallColor: 0xfecdd3,
    roofColor: 0x9f1239,
    accentColor: 0xfde047,
  },
  {
    id: 'bld-south-w2',
    name: 'Résidence Rubis',
    style: 'townhouse',
    x: -51,
    z: 114,
    width: 12,
    depth: 9,
    height: 9.5,
    rotationY: Math.PI,
    wallColor: 0xfda4af,
    roofColor: 0x881337,
    accentColor: 0xfef08a,
  },
  {
    id: 'bld-south-e2',
    name: 'Villa Saphir',
    style: 'townhouse',
    x: 51,
    z: 114,
    width: 12,
    depth: 9,
    height: 9.5,
    rotationY: Math.PI,
    wallColor: 0xc7d2fe,
    roofColor: 0x312e81,
    accentColor: 0x67e8f9,
  },

  // --- EXPANDED NORTH-WEST QUARTER (z in [21.2, 50.8], x in [-120.8, -71.2]) ---
  {
    id: 'bld-nw-santa',
    name: 'Chalet du Père Noël',
    style: 'chalet',
    x: -111,
    z: 28,
    width: 12,
    depth: 9,
    height: 8.2,
    rotationY: Math.PI,
    wallColor: 0x9f1239,
    roofColor: 0x14532d,
    accentColor: 0xfde047,
  },
  {
    id: 'bld-nw-toys',
    name: 'Atelier des Jouets',
    style: 'toyshop',
    x: -111,
    z: 43.5,
    width: 13,
    depth: 9.5,
    height: 10.2,
    rotationY: 0,
    wallColor: 0xa7f3d0,
    roofColor: 0xbe123c,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-nw-museum',
    name: 'Musée du Sucre',
    style: 'bank',
    x: -81,
    z: 28.5,
    width: 12,
    depth: 9.5,
    height: 11.0,
    rotationY: Math.PI,
    wallColor: 0xfef9c3,
    roofColor: 0x1e3a8a,
    accentColor: 0xfacc15,
  },
  {
    id: 'bld-nw-inn',
    name: 'Auberge des Rennes',
    style: 'hotel',
    x: -81,
    z: 43.5,
    width: 12,
    depth: 9.5,
    height: 13.5,
    rotationY: 0,
    wallColor: 0xfecdd3,
    roofColor: 0x701a75,
    accentColor: 0xfde047,
  },

  // --- EXPANDED WEST QUARTER (z in [61.2, 94.8], x in [-120.8, -71.2]) ---
  {
    id: 'bld-w-gingerbread',
    name: "Chalet Pain d'Épices",
    style: 'bakery',
    x: -111,
    z: 67.2,
    width: 12,
    depth: 8.5,
    height: 8.2,
    rotationY: Math.PI,
    wallColor: 0xd97706,
    roofColor: 0x9f1239,
    accentColor: 0xfef08a,
  },
  {
    id: 'bld-w-cocoa',
    name: 'Maison du Chocolat',
    style: 'chalet',
    x: -111,
    z: 88.8,
    width: 12,
    depth: 8.5,
    height: 8.4,
    rotationY: 0,
    wallColor: 0x78350f,
    roofColor: 0x166534,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-w-tower',
    name: "Tour de l'Étoile",
    style: 'clocktower',
    x: -81,
    z: 70.0,
    width: 9.5,
    depth: 9.5,
    height: 16.5,
    rotationY: Math.PI / 2,
    wallColor: 0xe0f2fe,
    roofColor: 0x1e3a8a,
    accentColor: 0xfde047,
  },
  {
    id: 'bld-w-theater',
    name: 'Théâtre Boréal',
    style: 'cinema',
    x: -81,
    z: 86.0,
    width: 10.0,
    depth: 11.0,
    height: 11.0,
    rotationY: -Math.PI / 2,
    wallColor: 0x1e1b4b,
    roofColor: 0x881337,
    accentColor: 0xf472b6,
  },

  // --- EXPANDED SOUTH-WEST QUARTER (z in [105.2, 166], x in [-120.8, -71.2]) ---
  {
    id: 'bld-sw-opera',
    name: 'Opéra des Neiges',
    style: 'bank',
    x: -81,
    z: 113.5,
    width: 12,
    depth: 9.5,
    height: 11.8,
    rotationY: Math.PI,
    wallColor: 0xf1f5f9,
    roofColor: 0x0f766e,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-sw-resort',
    name: 'Grand Chalet Alpin',
    style: 'chalet',
    x: -81,
    z: 134.5,
    width: 12,
    depth: 9.5,
    height: 12.6,
    rotationY: 0,
    wallColor: 0x92400e,
    roofColor: 0x991b1b,
    accentColor: 0xfef08a,
  },
  {
    id: 'bld-sw-chalet-s',
    name: 'Refuge du Sapin',
    style: 'chalet',
    x: -111,
    z: 160,
    width: 12,
    depth: 8.5,
    height: 8.5,
    rotationY: Math.PI,
    wallColor: 0xfde68a,
    roofColor: 0x14532d,
    accentColor: 0xef4444,
  },

  // --- EXPANDED FAR-WEST BORDER (x in [-144, -133], facing East toward Rue Polaire x = -126) ---
  {
    id: 'bld-farw-lutins',
    name: 'Boutique des Lutins',
    style: 'toyshop',
    x: -138,
    z: 36,
    width: 8.5,
    depth: 10.5,
    height: 9.0,
    rotationY: Math.PI / 2,
    wallColor: 0x6ee7b7,
    roofColor: 0xbe123c,
    accentColor: 0xfde047,
  },
  {
    id: 'bld-farw-palace',
    name: 'Pavillon Polaire',
    style: 'hotel',
    x: -138,
    z: 78,
    width: 9.0,
    depth: 10.5,
    height: 13.5,
    rotationY: Math.PI / 2,
    wallColor: 0xe9d5ff,
    roofColor: 0x312e81,
    accentColor: 0x38bdf8,
  },
  {
    id: 'bld-farw-observatory',
    name: "Observatoire d'Hiver",
    style: 'clocktower',
    x: -138,
    z: 124,
    width: 8.5,
    depth: 8.5,
    height: 15.5,
    rotationY: Math.PI / 2,
    wallColor: 0xcbd5e1,
    roofColor: 0x1e3a8a,
    accentColor: 0xfde047,
  },

  // --- EXPANDED SOUTH-EAST PROMENADE (x in [72.5, 82.5], between x=66 avenue & Aérodrome) ---
  {
    id: 'bld-se-hotel',
    name: "Hôtel de l'Aérodrome",
    style: 'townhouse',
    x: 77.5,
    z: 122,
    width: 8.2,
    depth: 9.0,
    height: 10.5,
    rotationY: -Math.PI / 2,
    wallColor: 0xbae6fd,
    roofColor: 0x1e3a8a,
    accentColor: 0xfbbf24,
  },
  {
    id: 'bld-se-cafe',
    name: 'Bistro des Pilotes',
    style: 'bakery',
    x: 77.5,
    z: 144,
    width: 8.2,
    depth: 9.0,
    height: 8.4,
    rotationY: -Math.PI / 2,
    wallColor: 0xfed7aa,
    roofColor: 0x9f1239,
    accentColor: 0xfef08a,
  },
];

// --- Bâtiments accessibles (intérieurs visitables) ---
export interface EnterableInterior {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  door: { side: 'east' | 'west'; x: number; centerZ: number; halfWidth: number };
}

const ENTERABLE_SPECS: Array<{ buildingId: string; name: string; doorSide: 'east' | 'west' }> = [
  { buildingId: 'bld-bakery', name: 'Pâtisserie Royale', doorSide: 'east' },
  { buildingId: 'bld-cinema', name: 'Cinéma Palace', doorSide: 'west' },
  { buildingId: 'bld-bank', name: 'Banque des Bonbons', doorSide: 'west' },
  { buildingId: 'bld-hotel', name: 'Grand Hôtel Caramel', doorSide: 'east' },
];

export function buildingWorldFootprint(b: CityBuildingConfig): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const swap = Math.abs(Math.abs(b.rotationY) - Math.PI / 2) < 0.01;
  const fx = swap ? b.depth : b.width;
  const fz = swap ? b.width : b.depth;
  return { minX: b.x - fx / 2, maxX: b.x + fx / 2, minZ: b.z - fz / 2, maxZ: b.z + fz / 2 };
}

export const ENTERABLE_INTERIORS: EnterableInterior[] = ENTERABLE_SPECS.map((spec) => {
  const b = CITY_BUILDINGS.find((x) => x.id === spec.buildingId)!;
  const fp = buildingWorldFootprint(b);
  return {
    id: spec.buildingId,
    name: spec.name,
    minX: fp.minX,
    maxX: fp.maxX,
    minZ: fp.minZ,
    maxZ: fp.maxZ,
    door: {
      side: spec.doorSide,
      x: spec.doorSide === 'east' ? fp.maxX : fp.minX,
      centerZ: b.z,
      halfWidth: 1.7,
    },
  };
});

export function isInsideInterior(pos: { x: number; z: number }): EnterableInterior | null {
  for (const int of ENTERABLE_INTERIORS) {
    if (pos.x >= int.minX && pos.x <= int.maxX && pos.z >= int.minZ && pos.z <= int.maxZ) return int;
  }
  return null;
}

function interiorWallBoxes(int: EnterableInterior): ObstacleBox[] {
  const t = 0.45;
  const { minX, maxX, minZ, maxZ, door } = int;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const dzN = door.centerZ - door.halfWidth;
  const dzS = door.centerZ + door.halfWidth;
  const walls: ObstacleBox[] = [
    { id: `${int.id}-wall-n`, x: cx, z: minZ, halfW: (maxX - minX) / 2 + t, halfD: t },
    { id: `${int.id}-wall-s`, x: cx, z: maxZ, halfW: (maxX - minX) / 2 + t, halfD: t },
  ];
  if (door.side === 'east') {
    walls.push({ id: `${int.id}-wall-w`, x: minX, z: cz, halfW: t, halfD: (maxZ - minZ) / 2 + t });
    walls.push({ id: `${int.id}-wall-e-n`, x: maxX, z: (minZ + dzN) / 2, halfW: t, halfD: (dzN - minZ) / 2 + t * 0.5 });
    walls.push({ id: `${int.id}-wall-e-s`, x: maxX, z: (maxZ + dzS) / 2, halfW: t, halfD: (maxZ - dzS) / 2 + t * 0.5 });
  } else {
    walls.push({ id: `${int.id}-wall-e`, x: maxX, z: cz, halfW: t, halfD: (maxZ - minZ) / 2 + t });
    walls.push({ id: `${int.id}-wall-w-n`, x: minX, z: (minZ + dzN) / 2, halfW: t, halfD: (dzN - minZ) / 2 + t * 0.5 });
    walls.push({ id: `${int.id}-wall-w-s`, x: minX, z: (maxZ + dzS) / 2, halfW: t, halfD: (maxZ - dzS) / 2 + t * 0.5 });
  }
  return walls;
}

export const CITY_TREES: CityTreeConfig[] = [
  // Casino Parvis flanking trees
  { x: -17, z: 42, scale: 1.05, tint: 0x10b981 },
  { x: 17, z: 42, scale: 1.05, tint: 0x10b981 },
  { x: -25, z: 45, scale: 0.95, tint: 0x34d399 },
  { x: 25, z: 45, scale: 0.95, tint: 0x34d399 },
  { x: -43, z: 45, scale: 1.0, tint: 0x059669 },
  { x: 43, z: 45, scale: 1.0, tint: 0x059669 },
  // Place de la Fontaine corners
  { x: -11, z: 68, scale: 1.1, tint: 0x10b981 },
  { x: 11, z: 68, scale: 1.1, tint: 0x34d399 },
  { x: -11, z: 88, scale: 1.1, tint: 0x34d399 },
  { x: 11, z: 88, scale: 1.1, tint: 0x10b981 },
  // Sidewalk boulevard trees
  { x: -28, z: 64, scale: 0.9, tint: 0x059669 },
  { x: 28, z: 64, scale: 0.9, tint: 0x059669 },
  { x: -28, z: 92, scale: 0.9, tint: 0x10b981 },
  { x: 28, z: 92, scale: 0.9, tint: 0x10b981 },
  // South Avenue trees
  { x: -9, z: 111, scale: 1.05, tint: 0x10b981 },
  { x: 9, z: 111, scale: 1.05, tint: 0x10b981 },
  { x: -34, z: 112, scale: 1.0, tint: 0x34d399 },
  { x: 34, z: 112, scale: 1.0, tint: 0x34d399 },
  // Inner East border trees
  { x: 72.5, z: 68, scale: 1.05, tint: 0x059669 },
  { x: 72.5, z: 88, scale: 1.05, tint: 0x10b981 },
  // Expanded NW Esplanade & Parc Ouest du Casino
  { x: -57, z: 14, scale: 1.05, tint: 0x10b981 },
  { x: -57, z: 32, scale: 1.0, tint: 0x059669 },
  { x: -49, z: 10, scale: 1.1, tint: 0x34d399 },
  { x: -75, z: 7.5, scale: 1.05, tint: 0x10b981 },
  { x: -108, z: 7.5, scale: 1.05, tint: 0x059669 },
  { x: -128, z: 7.5, scale: 1.0, tint: 0x34d399 },
  // Expanded West & Marché de Noël trees
  { x: -102.5, z: 26, scale: 0.95, tint: 0x059669 },
  { x: -102.5, z: 46, scale: 0.95, tint: 0x10b981 },
  { x: -73, z: 26, scale: 0.95, tint: 0x34d399 },
  { x: -73, z: 46, scale: 0.95, tint: 0x059669 },
  { x: -119, z: 72.5, scale: 0.9, tint: 0x10b981 },
  { x: -103, z: 72.5, scale: 0.9, tint: 0x34d399 },
  { x: -119, z: 83.5, scale: 0.9, tint: 0x34d399 },
  { x: -103, z: 83.5, scale: 0.9, tint: 0x10b981 },
  // Expanded SW & Patinoire trees
  { x: -119.5, z: 109, scale: 1.0, tint: 0x059669 },
  { x: -102.5, z: 109, scale: 1.0, tint: 0x10b981 },
  { x: -119.5, z: 139, scale: 1.0, tint: 0x10b981 },
  { x: -102.5, z: 139, scale: 1.0, tint: 0x34d399 },
  { x: -76, z: 158, scale: 1.05, tint: 0x059669 },
  { x: -88, z: 158, scale: 1.0, tint: 0x34d399 },
  // Far-West Avenue sidewalk trees
  { x: -135, z: 24, scale: 1.0, tint: 0x10b981 },
  { x: -135, z: 48, scale: 1.0, tint: 0x059669 },
  { x: -135, z: 66, scale: 1.0, tint: 0x34d399 },
  { x: -135, z: 90, scale: 1.0, tint: 0x10b981 },
  { x: -135, z: 112, scale: 1.0, tint: 0x059669 },
  { x: -135, z: 136, scale: 1.0, tint: 0x34d399 },
  // South-East Promenade trees
  { x: 57, z: 130, scale: 1.0, tint: 0x059669 },
  { x: 57, z: 148, scale: 1.05, tint: 0x10b981 },
  { x: 76, z: 110, scale: 0.95, tint: 0x34d399 },
];

export const CITY_LAMPS: CityLampConfig[] = [
  // Casino Parvis
  { x: -6.5, z: 42 },
  { x: 6.5, z: 42 },
  { x: -12.5, z: 49.5 },
  { x: 12.5, z: 49.5 },
  // Boulevard North edge (keep x in [49, 59] clear for Garage driveway!)
  { x: -26, z: 49.5 },
  { x: 26, z: 49.5 },
  { x: -46, z: 49.5 },
  { x: 45, z: 49.5 },
  { x: 63, z: 49.5 },
  // Place Royale
  { x: -8.5, z: 72 },
  { x: 8.5, z: 72 },
  { x: -8.5, z: 84 },
  { x: 8.5, z: 84 },
  // South Boulevard
  { x: -22, z: 93.5 },
  { x: 22, z: 93.5 },
  { x: -12, z: 106.5 },
  { x: 12, z: 106.5 },
  { x: -42, z: 106.5 },
  { x: 42, z: 106.5 },
  // Expanded West, NW & SW Avenues
  { x: -75, z: 49.5 },
  { x: -105, z: 49.5 },
  { x: -120, z: 22.5 },
  { x: -89, z: 22.5 },
  { x: -75, z: 93.5 },
  { x: -105, z: 93.5 },
  { x: -105, z: 106.5 },
  { x: -75, z: 106.5 },
  { x: -103, z: 141.5 },
  { x: -119, z: 141.5 },
  { x: -75, z: 141.5 },
  { x: -105, z: 154.5 },
  { x: -80, z: 154.5 },
  { x: -132.5, z: 48 },
  { x: -132.5, z: 90 },
  // South-East Promenade
  { x: 72.5, z: 114 },
  { x: 72.5, z: 134 },
];

export const CITY_BENCHES: CityBenchConfig[] = [
  { x: -6.2, z: 78, rotationY: Math.PI / 2 },
  { x: 6.2, z: 78, rotationY: -Math.PI / 2 },
  { x: 0, z: 71.8, rotationY: 0 },
  { x: 0, z: 84.2, rotationY: Math.PI },
  { x: -10.5, z: 44, rotationY: 0 },
  { x: 10.5, z: 44, rotationY: 0 },
  { x: -5.5, z: 109.5, rotationY: Math.PI },
  { x: 5.5, z: 109.5, rotationY: Math.PI },
  // Expanded Marché de Noël & Patinoire benches
  { x: -114.2, z: 78, rotationY: Math.PI / 2 },
  { x: -107.8, z: 78, rotationY: -Math.PI / 2 },
  { x: -119.3, z: 118, rotationY: Math.PI / 2 },
  { x: -119.3, z: 130, rotationY: Math.PI / 2 },
  { x: -102.7, z: 118, rotationY: -Math.PI / 2 },
  { x: -102.7, z: 130, rotationY: -Math.PI / 2 },
  { x: -55.0, z: 24, rotationY: -Math.PI / 2 },
];

export const CITY_CAFE_TABLES: Array<{ x: number; z: number }> = [
  { x: -15.5, z: 73.5 },
  { x: -15.5, z: 82.5 },
  { x: -15.5, z: 86.0 },
  { x: 72.5, z: 144 },
];

/** Mobilier bas-poly des intérieurs accessibles, en coordonnées LOCALES du bâtiment
 * (porte toujours sur la face locale +Z). Sert aux collisions ET aux visuels. */
export interface InteriorFurnitureSpec {
  id: string;
  lx: number;
  lz: number;
  halfW: number;
  halfD: number;
}

export const INTERIOR_FURNITURE_LOCAL: Record<string, InteriorFurnitureSpec[]> = {
  'bld-bakery': [
    { id: 'bakery-counter', lx: 0, lz: -4.9, halfW: 3.0, halfD: 0.8 },
    { id: 'bakery-display', lx: 2.2, lz: -2.6, halfW: 1.2, halfD: 0.7 },
    { id: 'bakery-oven', lx: -3.4, lz: -4.9, halfW: 1.1, halfD: 0.8 },
    { id: 'bakery-table-1', lx: -2.6, lz: 2.6, halfW: 0.8, halfD: 0.8 },
    { id: 'bakery-table-2', lx: 2.4, lz: 3.8, halfW: 0.8, halfD: 0.8 },
  ],
  'bld-cinema': [
    { id: 'cinema-screen', lx: 0, lz: -5.9, halfW: 4.0, halfD: 0.5 },
    { id: 'cinema-seats-n', lx: 0, lz: -1.5, halfW: 3.0, halfD: 1.6 },
    { id: 'cinema-seats-s', lx: 0, lz: 2.2, halfW: 3.0, halfD: 1.6 },
    { id: 'cinema-popcorn', lx: 3.6, lz: 4.4, halfW: 0.6, halfD: 0.6 },
  ],
  'bld-bank': [
    { id: 'bank-teller', lx: 0, lz: -4.4, halfW: 3.4, halfD: 0.8 },
    { id: 'bank-vault', lx: 4.9, lz: 0, halfW: 0.8, halfD: 1.7 },
    { id: 'bank-coins', lx: -4.6, lz: 3.4, halfW: 0.7, halfD: 0.7 },
  ],
  'bld-hotel': [
    { id: 'hotel-reception', lx: 0, lz: -4.4, halfW: 2.4, halfD: 0.9 },
    { id: 'hotel-sofa', lx: -4.6, lz: 1.8, halfW: 0.8, halfD: 1.7 },
    { id: 'hotel-lounge-table', lx: -3.2, lz: 1.8, halfW: 0.7, halfD: 0.7 },
    { id: 'hotel-stairs', lx: 4.9, lz: -3.9, halfW: 1.0, halfD: 1.5 },
  ],
};

function furnitureLocalToWorld(b: CityBuildingConfig, f: InteriorFurnitureSpec): ObstacleBox {
  const swap = Math.abs(Math.abs(b.rotationY) - Math.PI / 2) < 0.01;
  if (!swap) {
    const zSign = Math.cos(b.rotationY) >= 0 ? 1 : -1;
    return { id: f.id, x: b.x + f.lx, z: b.z + zSign * f.lz, halfW: f.halfW, halfD: f.halfD };
  }
  if (b.rotationY > 0) {
    return { id: f.id, x: b.x + f.lz, z: b.z - f.lx, halfW: f.halfD, halfD: f.halfW };
  }
  return { id: f.id, x: b.x - f.lz, z: b.z + f.lx, halfW: f.halfD, halfD: f.halfW };
}

/** Obstacles du mobilier des intérieurs accessibles (coordonnées monde). */
export const INTERIOR_FURNITURE_OBSTACLES: ObstacleBox[] = CITY_BUILDINGS.flatMap((b) => {
  const furniture = INTERIOR_FURNITURE_LOCAL[b.id];
  if (!furniture) return [];
  return furniture.map((f) => furnitureLocalToWorld(b, f));
});

export const CHRISTMAS_GRAND_TREES: ReadonlyArray<{ x: number; z: number; scale: number }> = [
  { x: -34, z: 44.5, scale: 1.0 },
  { x: 34, z: 44.5, scale: 1.0 },
  { x: -111, z: 78, scale: 1.08 }, // Place du Marché de Noël
  { x: -53, z: 24, scale: 0.96 }, // Parc Ouest du Casino
];

export const CHRISTMAS_SNOWMEN: ReadonlyArray<{ x: number; z: number; rotationY: number }> = [
  { x: -14.5, z: 42.5, rotationY: 0.18 },
  { x: 14.5, z: 42.5, rotationY: -0.18 },
  { x: -13.5, z: 108.5, rotationY: Math.PI - 0.18 },
  { x: 13.5, z: 108.5, rotationY: Math.PI + 0.18 },
  { x: -114.2, z: 109.2, rotationY: 0.28 },
  { x: -107.8, z: 138.8, rotationY: Math.PI - 0.28 },
  { x: -57, z: 27.5, rotationY: Math.PI * 0.45 },
  { x: 74, z: 112.5, rotationY: -Math.PI * 0.4 },
];

export const CHRISTMAS_CANDY_CANES: ReadonlyArray<{ x: number; z: number; rotationY: number }> = [
  { x: -6.4, z: 38.6, rotationY: 0.25 },
  { x: 6.4, z: 38.6, rotationY: Math.PI - 0.25 },
  { x: -21.0, z: 42.2, rotationY: 0.15 },
  { x: 21.0, z: 42.2, rotationY: Math.PI - 0.15 },
  { x: -5.8, z: 111.5, rotationY: 0.25 },
  { x: 5.8, z: 111.5, rotationY: Math.PI - 0.25 },
  { x: -115.5, z: 111.0, rotationY: 0.2 },
  { x: -106.5, z: 111.0, rotationY: Math.PI - 0.2 },
  { x: -115.5, z: 137.0, rotationY: 0.2 },
  { x: -106.5, z: 137.0, rotationY: Math.PI - 0.2 },
];

export const SHOP_OBSTACLES: ObstacleBox[] = shopObstacles().map((s) => ({
  id: s.id,
  x: s.x,
  z: s.z,
  halfW: s.halfW,
  halfD: s.halfD,
}));

export const CITY_STATIC_OBSTACLES: ObstacleBox[] = [
  // Exterior faces of the Casino wings so players cannot clip from outside back into walls
  { id: 'ext-casino-wing-w', x: -32, z: 35.4, halfW: 10.3, halfD: 0.45 },
  { id: 'ext-casino-wing-e', x: 32, z: 35.4, halfW: 10.3, halfD: 0.45 },
  // Casino portico pillars on the Parvis
  { id: 'ext-portico-l1', x: -4.8, z: 40.5, halfW: 0.45, halfD: 0.45 },
  { id: 'ext-portico-r1', x: 4.8, z: 40.5, halfW: 0.45, halfD: 0.45 },
  // Walk-in Garage Candy Motors walls (bay doorway x in [50, 58] at z=48.6 is completely open!)
  { id: 'garage-wall-back', x: 54, z: 38.2, halfW: 8.2, halfD: 0.4 },
  { id: 'garage-wall-left', x: 45.8, z: 43.4, halfW: 0.4, halfD: 5.4 },
  { id: 'garage-wall-right', x: 62.2, z: 43.4, halfW: 0.4, halfD: 5.4 },
  { id: 'garage-wall-front-l', x: 47.9, z: 48.6, halfW: 2.1, halfD: 0.4 },
  { id: 'garage-wall-front-r', x: 60.1, z: 48.6, halfW: 2.1, halfD: 0.4 },
  { id: 'garage-turntable', x: 54, z: 41.8, halfW: 1.7, halfD: 1.2 },
  { id: 'garage-desk', x: 48.0, z: 42.0, halfW: 0.9, halfD: 1.5 },
  // Atelier réaménagé
  { id: 'garage-lift', x: 58.6, z: 40.6, halfW: 1.9, halfD: 2.6 },
  { id: 'garage-workbench', x: 49.4, z: 39.0, halfW: 2.4, halfD: 0.75 },
  { id: 'garage-shelf-w', x: 46.6, z: 44.9, halfW: 0.6, halfD: 2.0 },
  { id: 'garage-tire-stack', x: 60.6, z: 46.6, halfW: 0.8, halfD: 0.8 },
  { id: 'garage-oil-drums', x: 46.9, z: 41.4, halfW: 0.65, halfD: 0.65 },
  // Central Place Royale Fountain
  { id: 'city-fountain', x: 0, z: 78, halfW: 2.8, halfD: 2.8 },
  // Grande Patinoire de Noël low perimeter boards (leave 4.4m wide entrances open N/S & East center!)
  { id: 'rink-rail-w', x: -118.0, z: 124.0, halfW: 0.35, halfD: 12.0 },
  { id: 'rink-rail-n-l', x: -115.6, z: 112.0, halfW: 2.4, halfD: 0.35 },
  { id: 'rink-rail-n-r', x: -106.4, z: 112.0, halfW: 2.4, halfD: 0.35 },
  { id: 'rink-rail-s-l', x: -115.6, z: 136.0, halfW: 2.4, halfD: 0.35 },
  { id: 'rink-rail-s-r', x: -106.4, z: 136.0, halfW: 2.4, halfD: 0.35 },
  { id: 'rink-rail-e-n', x: -104.0, z: 116.2, halfW: 0.35, halfD: 4.2 },
  { id: 'rink-rail-e-s', x: -104.0, z: 131.8, halfW: 0.35, halfD: 4.2 },
  // Chalets du Marché de Noël
  ...CHRISTMAS_MARKET_STALLS.map((st) => ({
    id: st.id,
    x: st.x,
    z: st.z,
    halfW: 1.15,
    halfD: 1.55,
  })),
  // City Buildings
  ...CITY_BUILDINGS.flatMap((b) => {
    const interior = ENTERABLE_INTERIORS.find((e) => e.id === b.id);
    if (interior) {
      return interiorWallBoxes(interior);
    }
    const fp = buildingWorldFootprint(b);
    return [
      {
        id: b.id,
        x: b.x,
        z: b.z,
        halfW: (fp.maxX - fp.minX) * 0.5 + 0.15,
        halfD: (fp.maxZ - fp.minZ) * 0.5 + 0.15,
      },
    ];
  }),
  // Mobilier des intérieurs accessibles
  ...INTERIOR_FURNITURE_OBSTACLES,
  ...SHOP_OBSTACLES,
  // Tree trunks
  ...CITY_TREES.map((t, idx) => ({
    id: `city-tree-${idx}`,
    x: t.x,
    z: t.z,
    halfW: 0.42,
    halfD: 0.42,
  })),
  // Café terrace tables
  ...CITY_CAFE_TABLES.map((ct, idx) => ({
    id: `city-cafe-${idx}`,
    x: ct.x,
    z: ct.z,
    halfW: 0.8,
    halfD: 0.8,
  })),
  // Grands Sapins de Noël Royaux (avec cadeaux au pied)
  ...CHRISTMAS_GRAND_TREES.map((gt, idx) => ({
    id: `xmas-grand-tree-${idx}`,
    x: gt.x,
    z: gt.z,
    halfW: 1.45,
    halfD: 1.45,
  })),
  // Bonhommes de neige
  ...CHRISTMAS_SNOWMEN.map((sm, idx) => ({
    id: `xmas-snowman-${idx}`,
    x: sm.x,
    z: sm.z,
    halfW: 0.68,
    halfD: 0.68,
  })),
  // Sucres d'orge géants
  ...CHRISTMAS_CANDY_CANES.map((cc, idx) => ({
    id: `xmas-candycane-${idx}`,
    x: cc.x,
    z: cc.z,
    halfW: 0.42,
    halfD: 0.42,
  })),
];
