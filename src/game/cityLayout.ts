import { ObstacleBox, WalkableZone } from './config';

export interface CityRoadSegment {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  orientation: 'ew' | 'ns';
}

export type BuildingStyle = 'hotel' | 'bakery' | 'bank' | 'cinema' | 'clocktower' | 'townhouse';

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

export const CITY_WALKABLE_ZONES: WalkableZone[] = [CITY_PORTAL_ZONE, CITY_MAIN_ZONE];

/**
 * Road network forming a 3-block closed loop grid:
 * - 2 East-West boulevards (z = 56, z = 100), 10.4m wide, spanning x in [-71, 71]
 * - 4 North-South avenues (x = -66, -36, 36, 66), 10.4m wide, spanning z in [51, 105]
 */
export const CITY_ROADS: CityRoadSegment[] = [
  { id: 'road-blvd-north', x: 0, z: 56, width: 142.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-blvd-south', x: 0, z: 100, width: 142.4, depth: 10.4, orientation: 'ew' },
  { id: 'road-ns-far-west', x: -66, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
  { id: 'road-ns-west', x: -36, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
  { id: 'road-ns-east', x: 36, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
  { id: 'road-ns-far-east', x: 66, z: 78, width: 10.4, depth: 54.4, orientation: 'ns' },
];

export interface CityCrosswalkConfig {
  x: number;
  z: number;
  /** true = pedestrians cross East-West across an N-S road; false = pedestrians cross North-South across an E-W road */
  alongX: boolean;
}

export const CITY_CROSSWALKS: CityCrosswalkConfig[] = [
  // East-West boulevards (z = 56, z = 100): pedestrians cross North-South
  { x: 0, z: 56, alongX: false },
  { x: 0, z: 100, alongX: false },
  { x: -24, z: 56, alongX: false },
  { x: 24, z: 56, alongX: false },
  { x: -24, z: 100, alongX: false },
  { x: 24, z: 100, alongX: false },
  // North-South avenues (x = -36, x = 36): pedestrians cross East-West
  { x: -36, z: 65, alongX: true },
  { x: 36, z: 65, alongX: true },
  { x: -36, z: 91, alongX: true },
  { x: 36, z: 91, alongX: true },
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

  // West Block (x in [-59, -43], z in [63, 93])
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
];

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
  // Outer boulevard trees
  { x: -72.5, z: 68, scale: 1.05, tint: 0x059669 },
  { x: -72.5, z: 88, scale: 1.05, tint: 0x10b981 },
  { x: 72.5, z: 68, scale: 1.05, tint: 0x059669 },
  { x: 72.5, z: 88, scale: 1.05, tint: 0x10b981 },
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
];

export const CITY_CAFE_TABLES: Array<{ x: number; z: number }> = [
  { x: -15.5, z: 73.5 },
  { x: -15.5, z: 78.0 },
  { x: -15.5, z: 82.5 },
];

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
  // Central Place Royale Fountain
  { id: 'city-fountain', x: 0, z: 78, halfW: 2.8, halfD: 2.8 },
  // All City Buildings
  ...CITY_BUILDINGS.map((b) => ({
    id: b.id,
    x: b.x,
    z: b.z,
    halfW: b.width * 0.5 + 0.15,
    halfD: b.depth * 0.5 + 0.15,
  })),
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
];
