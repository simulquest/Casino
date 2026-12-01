/**
 * Global configuration: 10-salon grand palace, 9 wide corridors, 17 unique mini-game booths,
 * and 10 hidden candy treasure chests for Candy Casino.
 */

export type MiniGameId =
  | 'slots'
  | 'wheel'
  | 'dice'
  | 'memory'
  | 'blackjack'
  | 'roulette'
  | 'chest'
  | 'hilow'
  | 'scratch'
  | 'cups'
  | 'keno'
  | 'coinflip'
  | 'plinko'
  | 'mines'
  | 'crash'
  | 'rps'
  | 'tower'
  | 'war'
  | 'arcade'
  | 'poker'
  | 'baccarat'
  | 'claw'
  | 'craps'
  | 'racebet';

export type GameScreenState = 'title' | 'playing' | 'paused';

export interface ObstacleBox {
  id: string;
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  /** Base verticale du bloc (défaut 0 — utile pour l'étage mezzanine). */
  y0?: number;
  /** Hauteur de blocage caméra (défaut 8 = mur complet). */
  h?: number;
}

export interface WalkableZone {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BoothConfig {
  id: MiniGameId;
  name: string;
  subtitle: string;
  shortDesc: string;
  roomLabel: string;
  x: number;
  z: number;
  rotationY: number;
  accentHex: number;
  accentCss: string;
  halfW: number;
  halfD: number;
  interactRadius: number;
  /** Hauteur du plancher support (0 = rez-de-chaussée, 4.55 = mezzanine). */
  baseY?: number;
}

export interface HiddenChestConfig {
  id: string;
  label: string;
  roomLabel: string;
  x: number;
  z: number;
  rotationY: number;
  reward: number;
  halfW: number;
  halfD: number;
  interactRadius: number;
}

export const WALL_HEIGHT = 7.6;
export const CORRIDOR_HEIGHT = 6.0;
export const PLAYER_RADIUS = 0.52;
export const NPC_RADIUS = 0.46;

export const INITIAL_CANDIES = 100;
export const RESCUE_CANDIES = 50;
export const CANDY_STORAGE_KEY = 'candy_casino_balance_v1';
export const CHESTS_STORAGE_KEY = 'candy_casino_chests_v1';

export const PLAYER_SPAWN = {
  x: 0,
  z: 1.2,
  rotationY: Math.PI, // Facing north (-Z) toward the Grand Corridor & Sanctuary
};

export const WORLD_MIN_X = -42;
export const WORLD_MAX_X = 42;
export const WORLD_MIN_Z = -59;
export const WORLD_MAX_Z = 37;
export const ROOM_BOUNDARY_WIDTH = WORLD_MAX_X - WORLD_MIN_X; // 84m
export const ROOM_BOUNDARY_DEPTH = WORLD_MAX_Z - WORLD_MIN_Z; // 96m

/**
 * 10 Distinct Salons + 9 Grand Corridors (8m wide x 10-12m long x 6m tall):
 * 1. Salon Central:             x [-12, 12],  z [-11, 11]  (24m x 22m)
 * 2. Salon Royal · Ouest:       x [-40, -24], z [-11, 11]  (16m x 22m)
 * 3. Salon Saphir · Nord-Ouest: x [-42, -22], z [-35, -21] (20m x 14m)
 * 4. Salon Rubis · Sud-Ouest:   x [-42, -22], z [21, 35]   (20m x 14m)
 * 5. Salon Diamant · Est:       x [24, 40],   z [-11, 11]  (16m x 22m)
 * 6. Salon Topaze · Nord-Est:   x [22, 42],   z [-35, -21] (20m x 14m)
 * 7. Salon Améthyste · Sud-Est: x [22, 42],   z [21, 35]   (20m x 14m)
 * 8. Salon Impérial · Nord:     x [-14, 14],  z [-37, -23] (28m x 14m)
 * 9. Salon d'Or · Sanctuaire:   x [-12, 12],  z [-59, -47] (24m x 12m)
 * 10. Salon Émeraude · Sud:     x [-14, 14],  z [23, 37]   (28m x 14m)
 */
export const WALKABLE_ZONES: WalkableZone[] = [
  { id: 'central', label: 'Salon Central', minX: -12, maxX: 12, minZ: -11, maxZ: 11 },
  { id: 'corridor-west', label: 'Couloir Ouest', minX: -25.2, maxX: -10.8, minZ: -4.0, maxZ: 4.0 },
  { id: 'west', label: 'Salon Royal · Ouest', minX: -40, maxX: -24, minZ: -11, maxZ: 11 },
  { id: 'corridor-nw', label: 'Couloir Nord-Ouest', minX: -36.0, maxX: -28.0, minZ: -22.2, maxZ: -9.8 },
  { id: 'nw', label: 'Salon Saphir · Nord-Ouest', minX: -42, maxX: -22, minZ: -35, maxZ: -21 },
  { id: 'corridor-sw', label: 'Couloir Sud-Ouest', minX: -36.0, maxX: -28.0, minZ: 9.8, maxZ: 22.2 },
  { id: 'sw', label: 'Salon Rubis · Sud-Ouest', minX: -42, maxX: -22, minZ: 21, maxZ: 35 },
  { id: 'corridor-east', label: 'Couloir Est', minX: 10.8, maxX: 25.2, minZ: -4.0, maxZ: 4.0 },
  { id: 'east', label: 'Salon Diamant · Est', minX: 24, maxX: 40, minZ: -11, maxZ: 11 },
  { id: 'corridor-ne', label: 'Couloir Nord-Est', minX: 28.0, maxX: 36.0, minZ: -22.2, maxZ: -9.8 },
  { id: 'ne', label: 'Salon Topaze · Nord-Est', minX: 22, maxX: 42, minZ: -35, maxZ: -21 },
  { id: 'corridor-se', label: 'Couloir Sud-Est', minX: 28.0, maxX: 36.0, minZ: 9.8, maxZ: 22.2 },
  { id: 'se', label: 'Salon Améthyste · Sud-Est', minX: 22, maxX: 42, minZ: 21, maxZ: 35 },
  { id: 'corridor-north', label: 'Couloir Nord', minX: -4.0, maxX: 4.0, minZ: -24.2, maxZ: -9.8 },
  { id: 'north', label: 'Salon Impérial · Nord', minX: -14, maxX: 14, minZ: -37, maxZ: -23 },
  { id: 'corridor-far-north', label: 'Couloir du Trésor', minX: -4.0, maxX: 4.0, minZ: -48.2, maxZ: -35.8 },
  { id: 'far-north', label: "Salon d'Or · Sanctuaire", minX: -12, maxX: 12, minZ: -59, maxZ: -47 },
  { id: 'corridor-south', label: 'Couloir Sud', minX: -4.0, maxX: 4.0, minZ: 9.8, maxZ: 24.2 },
  { id: 'south', label: 'Salon Émeraude · Sud', minX: -14, maxX: 14, minZ: 23, maxZ: 37 },
];

export const BOOTHS: BoothConfig[] = [
  // --- 1. Salon Central (4 classic booths) ---
  {
    id: 'slots',
    name: "Machine à Sous « Sucre d'Or »",
    subtitle: '3 Rouleaux Royaux',
    shortDesc: 'Alignez 2 ou 3 confiseries pour décrocher le jackpot doré.',
    roomLabel: 'Salon Central',
    x: -6.8,
    z: -5.8,
    rotationY: Math.PI * 0.22,
    accentHex: 0xffb830,
    accentCss: '#ffb830',
    halfW: 1.15,
    halfD: 0.95,
    interactRadius: 3.35,
  },
  {
    id: 'wheel',
    name: 'Roue « Caramel Royal »',
    subtitle: 'Multiplicateurs jusqu’à ×5',
    shortDesc: 'Faites tourner la grande roue sucrée et multipliez votre mise.',
    roomLabel: 'Salon Central',
    x: 6.8,
    z: -5.8,
    rotationY: -Math.PI * 0.22,
    accentHex: 0xff4d79,
    accentCss: '#ff4d79',
    halfW: 1.25,
    halfD: 1.0,
    interactRadius: 3.4,
  },
  {
    id: 'dice',
    name: 'Dés Sucrés « Bonbon Dice »',
    subtitle: 'Paris & Doubles ×5',
    shortDesc: 'Pariez sur Bas, Pile 7, Haut ou Double avec deux dés porte-bonheur.',
    roomLabel: 'Salon Central',
    x: -6.8,
    z: 5.8,
    rotationY: Math.PI * 0.72,
    accentHex: 0x38d9a9,
    accentCss: '#38d9a9',
    halfW: 1.25,
    halfD: 1.0,
    interactRadius: 3.35,
  },
  {
    id: 'memory',
    name: 'Praline « Memory Gourmand »',
    subtitle: '4 Paires · Gain ×2.5',
    shortDesc: 'Retrouvez les 4 paires de friandises avant d’épuiser vos essais.',
    roomLabel: 'Salon Central',
    x: 6.8,
    z: 5.8,
    rotationY: -Math.PI * 0.72,
    accentHex: 0xb185ff,
    accentCss: '#b185ff',
    halfW: 1.15,
    halfD: 0.95,
    interactRadius: 3.35,
  },

  // --- 2. Salon Royal · Ouest (2 booths) ---
  {
    id: 'blackjack',
    name: 'Blackjack « Praline 21 »',
    subtitle: 'Table du Croupier · Gain ×2 / ×2.5',
    shortDesc: 'Approchez-vous de 21 sans dépasser pour battre la main du croupier.',
    roomLabel: 'Salon Royal · Ouest',
    x: -28.0,
    z: -6.2,
    rotationY: Math.PI * 0.14,
    accentHex: 0x60a5fa,
    accentCss: '#60a5fa',
    halfW: 1.35,
    halfD: 1.05,
    interactRadius: 3.45,
  },
  {
    id: 'roulette',
    name: 'Roulette « Velours Rubis »',
    subtitle: 'Rouge/Noir ×2 · Zéro ×12',
    shortDesc: 'Misez sur la couleur, la parité ou le Zéro Doré avant le lancer de bille.',
    roomLabel: 'Salon Royal · Ouest',
    x: -28.0,
    z: 6.2,
    rotationY: Math.PI * 0.86,
    accentHex: 0xf43f5e,
    accentCss: '#f43f5e',
    halfW: 1.35,
    halfD: 1.05,
    interactRadius: 3.45,
  },

  // --- 3. Salon Saphir · Nord-Ouest (NEW: Plinko) ---
  {
    id: 'plinko',
    name: 'Plinko « Cascade Caramel »',
    subtitle: 'Plateau à Clous · Jusqu’à ×6',
    shortDesc: 'Lâchez une bille sucrée depuis le couloir de votre choix et visez les bords dorés.',
    roomLabel: 'Salon Saphir · Nord-Ouest',
    x: -32.0,
    z: -29.5,
    rotationY: 0,
    accentHex: 0x38bdf8,
    accentCss: '#38bdf8',
    halfW: 1.3,
    halfD: 1.0,
    interactRadius: 3.5,
  },

  // --- 4. Salon Rubis · Sud-Ouest (NEW: Mines) ---
  {
    id: 'mines',
    name: 'Démineur « Pralines Piégées »',
    subtitle: 'Grille 3×3 · Jusqu’à ×7.5',
    shortDesc: 'Révélez les bonbons cachés sans toucher aux 2 bombes acides et encaissez !',
    roomLabel: 'Salon Rubis · Sud-Ouest',
    x: -32.0,
    z: 29.5,
    rotationY: Math.PI,
    accentHex: 0xfb7185,
    accentCss: '#fb7185',
    halfW: 1.3,
    halfD: 1.0,
    interactRadius: 3.5,
  },

  // --- 5. Salon Diamant · Est (2 booths) ---
  {
    id: 'chest',
    name: 'Coffres « Trésor Guimauve »',
    subtitle: '3 Coffres · Jusqu’à ×5',
    shortDesc: 'Choisissez l’un des 3 coffres dorés pour révéler votre multiplicateur.',
    roomLabel: 'Salon Diamant · Est',
    x: 28.0,
    z: -6.2,
    rotationY: -Math.PI * 0.14,
    accentHex: 0xfacc15,
    accentCss: '#facc15',
    halfW: 1.25,
    halfD: 1.0,
    interactRadius: 3.4,
  },
  {
    id: 'hilow',
    name: 'Carte Royale « Plus ou Moins »',
    subtitle: 'Série Gagnante ×1.8 par palier',
    shortDesc: 'Devinez si la prochaine carte est plus haute ou plus basse et encaissez.',
    roomLabel: 'Salon Diamant · Est',
    x: 28.0,
    z: 6.2,
    rotationY: -Math.PI * 0.86,
    accentHex: 0x2dd4bf,
    accentCss: '#2dd4bf',
    halfW: 1.25,
    halfD: 1.0,
    interactRadius: 3.4,
  },

  // --- 6. Salon Topaze · Nord-Est (NEW: Crash Rocket) ---
  {
    id: 'crash',
    name: 'Fusée « Sucre Spatial »',
    subtitle: 'Multiplicateur en Vol · Jusqu’à ×10',
    shortDesc: 'Éjectez-vous avec les gains avant que la fusée bonbon n’explose en plein vol !',
    roomLabel: 'Salon Topaze · Nord-Est',
    x: 32.0,
    z: -29.5,
    rotationY: 0,
    accentHex: 0xfb923c,
    accentCss: '#fb923c',
    halfW: 1.3,
    halfD: 1.0,
    interactRadius: 3.5,
  },

  // --- 7. Salon Améthyste · Sud-Est (NEW: RPS Duel) ---
  {
    id: 'rps',
    name: 'Duel « Rocher · Gaufre · Sucre »',
    subtitle: 'Face-à-Face · Gain ×2.1',
    shortDesc: 'Affrontez le croupier au duel tactique des confiseries pour doubler votre mise.',
    roomLabel: 'Salon Améthyste · Sud-Est',
    x: 32.0,
    z: 29.5,
    rotationY: Math.PI,
    accentHex: 0xc084fc,
    accentCss: '#c084fc',
    halfW: 1.3,
    halfD: 1.0,
    interactRadius: 3.5,
  },

  // --- 8. Salon Impérial · Nord (2 booths) ---
  {
    id: 'scratch',
    name: "Ticket « Poussière d'Or »",
    subtitle: 'Grattage Royal · Jusqu’à ×8',
    shortDesc: 'Grattez 3 cases dorées : 3 symboles identiques déclenchent le gros lot.',
    roomLabel: 'Salon Impérial · Nord',
    x: -8.5,
    z: -30.0,
    rotationY: Math.PI * 0.16,
    accentHex: 0xf59e0b,
    accentCss: '#f59e0b',
    halfW: 1.2,
    halfD: 0.95,
    interactRadius: 3.4,
  },
  {
    id: 'cups',
    name: 'Bonneteau « Cloches Caramel »',
    subtitle: 'Trouvez la Perle · Gain ×2.8',
    shortDesc: 'Suivez la cloche dorée cachant le bonbon diamant après le mélange.',
    roomLabel: 'Salon Impérial · Nord',
    x: 8.5,
    z: -30.0,
    rotationY: -Math.PI * 0.16,
    accentHex: 0xec4899,
    accentCss: '#ec4899',
    halfW: 1.3,
    halfD: 1.0,
    interactRadius: 3.4,
  },

  // --- 9. Salon d'Or · Sanctuaire (NEW: Imperial Tower) ---
  {
    id: 'tower',
    name: 'Tour Impériale « Escaliers d’Or »',
    subtitle: '4 Étages Secrets · Jusqu’à ×9',
    shortDesc: 'Grimpez les 4 étages en ouvrant les bonnes portes dorées et encaissez au sommet.',
    roomLabel: "Salon d'Or · Sanctuaire",
    x: 0,
    z: -53.8,
    rotationY: 0,
    accentHex: 0xfde047,
    accentCss: '#fde047',
    halfW: 1.4,
    halfD: 1.05,
    interactRadius: 3.6,
  },

  // --- 10. Salon Émeraude · Sud (2 booths) ---
  {
    id: 'keno',
    name: 'Loto Sucré « Keno Royal »',
    subtitle: '3 Numéros · Jusqu’à ×10',
    shortDesc: 'Choisissez 3 numéros porte-bonheur sur 12 et suivez le tirage.',
    roomLabel: 'Salon Émeraude · Sud',
    x: -8.5,
    z: 29.8,
    rotationY: Math.PI * 0.84,
    accentHex: 0x22c55e,
    accentCss: '#22c55e',
    halfW: 1.25,
    halfD: 0.95,
    interactRadius: 3.4,
  },
  {
    id: 'coinflip',
    name: 'Pièce d’Or « Pile ou Face »',
    subtitle: 'Quitte ou Double ×1.95',
    shortDesc: 'Choisissez Couronne ou Diamant et lancez le louis de sucre.',
    roomLabel: 'Salon Émeraude · Sud',
    x: 8.5,
    z: 29.8,
    rotationY: -Math.PI * 0.84,
    accentHex: 0xfde047,
    accentCss: '#fde047',
    halfW: 1.2,
    halfD: 0.95,
    interactRadius: 3.4,
  },

  // --- Étage Mezzanine · Foyer de l’Étage (1 booth) ---
  {
    id: 'craps',
    name: 'Craps Impérial « Dés d’Or »',
    subtitle: 'Table Royale · Jusqu’à ×5',
    shortDesc: 'Misez sur Passe (7/11), Craps, Field ou Double Exact et lancez les dés d’or.',
    roomLabel: 'Foyer de l’Étage',
    x: 63.8,
    z: -5.4,
    rotationY: 0,
    accentHex: 0xf43f5e,
    accentCss: '#f43f5e',
    halfW: 1.35,
    halfD: 1.0,
    interactRadius: 3.45,
    baseY: 4.55,
  },

  // --- Étage Mezzanine · Salon Céleste (3 booths) ---
  {
    id: 'baccarat',
    name: 'Baccarat « Diamant Céleste »',
    subtitle: 'Punto Banco · Jusqu’à ×8',
    shortDesc: 'Misez sur Joueur (×2), Banque (×1.95) ou Égalité (×8) sous les étoiles du salon.',
    roomLabel: 'Salon Céleste',
    x: 65.0,
    z: -17.5,
    rotationY: 0,
    accentHex: 0x67e8f9,
    accentCss: '#67e8f9',
    halfW: 1.35,
    halfD: 1.05,
    interactRadius: 3.45,
    baseY: 4.55,
  },
  {
    id: 'war',
    name: 'Bataille « Guerre Sucrée »',
    subtitle: 'Duel de Cartes · Gain ×2',
    shortDesc: 'Tirez une carte contre le croupier : la plus haute rafle le double de votre mise !',
    roomLabel: 'Salon Céleste',
    x: 65.0,
    z: -30.5,
    rotationY: 0,
    accentHex: 0xf472b6,
    accentCss: '#f472b6',
    halfW: 1.35,
    halfD: 1.05,
    interactRadius: 3.45,
    baseY: 4.55,
  },
  {
    id: 'arcade',
    name: 'Arcade « Éclair Réflexe »',
    subtitle: '5 Niveaux · Jusqu’à ×4',
    shortDesc: 'Stoppez le curseur dans la zone dorée à chaque niveau et encaissez au sommet.',
    roomLabel: 'Salon Céleste',
    x: 65.0,
    z: -50.0,
    rotationY: 0,
    accentHex: 0x38bdf8,
    accentCss: '#38bdf8',
    halfW: 1.15,
    halfD: 0.95,
    interactRadius: 3.4,
    baseY: 4.55,
  },

  // --- Étage Mezzanine · Salon Néon (2 booths) ---
  {
    id: 'poker',
    name: 'Candy Poker « Main Royale »',
    subtitle: 'Vidéo Poker · Jusqu’à ×50',
    shortDesc: 'Gardez les meilleures cartes, piochez les autres et visez la Quinte Flush Royale !',
    roomLabel: 'Salon Néon',
    x: 80.5,
    z: -29.5,
    rotationY: 0,
    accentHex: 0xc084fc,
    accentCss: '#c084fc',
    halfW: 1.35,
    halfD: 1.05,
    interactRadius: 3.45,
    baseY: 4.55,
  },
  {
    id: 'claw',
    name: 'Pince Dorée « Attrape-Bonbons »',
    subtitle: 'Grue Néon · Jusqu’à ×8',
    shortDesc: 'Alignez la grue lumineuse et lâchez la pince pour saisir le bonbon couronné !',
    roomLabel: 'Salon Néon',
    x: 80.5,
    z: -48.5,
    rotationY: 0,
    accentHex: 0x34d399,
    accentCss: '#34d399',
    halfW: 1.2,
    halfD: 1.0,
    interactRadius: 3.45,
    baseY: 4.55,
  },

  // --- Circuit Vitesse · Pavilion des Paris (1 booth) ---
  {
    id: 'racebet',
    name: 'Totalisateur « Pari Sucré »',
    subtitle: '4 Coureurs · Cotes jusqu’à ×7.5',
    shortDesc: 'Misez vos bonbons sur le pilote de votre choix et regardez la course se dérouler !',
    roomLabel: 'Pavillon des Paris',
    x: 46.8,
    z: 156.0,
    rotationY: -Math.PI / 2,
    accentHex: 0xfb923c,
    accentCss: '#fb923c',
    halfW: 1.35,
    halfD: 1.0,
    interactRadius: 3.6,
  },
];

/**
 * 10 Secret Hidden Candy Chests tucked behind pillars, lounges & corners across the 10-salon palace.
 */
export const HIDDEN_CHESTS: HiddenChestConfig[] = [
  { id: 'hc-central-ne', label: 'Coffre du Salon Central', roomLabel: 'Salon Central', x: 10.6, z: -9.6, rotationY: -Math.PI * 0.25, reward: 20, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-central-sw', label: 'Coffre du Tapissier', roomLabel: 'Salon Central', x: -10.6, z: 9.6, rotationY: Math.PI * 0.75, reward: 20, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-west-royal', label: 'Coffre du Salon Royal', roomLabel: 'Salon Royal · Ouest', x: -38.6, z: 0, rotationY: Math.PI / 2, reward: 35, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-east-diamant', label: 'Coffre de la Fontaine', roomLabel: 'Salon Diamant · Est', x: 38.6, z: 0, rotationY: -Math.PI / 2, reward: 35, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-nw-saphir', label: 'Coffre Saphir', roomLabel: 'Salon Saphir · Nord-Ouest', x: -40.4, z: -33.4, rotationY: Math.PI * 0.25, reward: 50, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-sw-rubis', label: 'Coffre Rubis', roomLabel: 'Salon Rubis · Sud-Ouest', x: -40.4, z: 33.4, rotationY: Math.PI * 0.75, reward: 50, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-ne-topaze', label: 'Coffre Topaze', roomLabel: 'Salon Topaze · Nord-Est', x: 40.4, z: -33.4, rotationY: -Math.PI * 0.25, reward: 50, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-se-amethyste', label: 'Coffre Améthyste', roomLabel: 'Salon Améthyste · Sud-Est', x: 40.4, z: 33.4, rotationY: -Math.PI * 0.75, reward: 50, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-north-imperial', label: 'Coffre Impérial', roomLabel: 'Salon Impérial · Nord', x: -12.4, z: -35.4, rotationY: Math.PI * 0.2, reward: 40, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-sanctuary-gold', label: 'Grand Coffre du Sanctuaire', roomLabel: "Salon d'Or · Sanctuaire", x: 10.2, z: -57.4, rotationY: -Math.PI * 0.2, reward: 75, halfW: 0.52, halfD: 0.42, interactRadius: 2.6 },
  { id: 'hc-mezzanine-foyer', label: 'Coffre du Foyer Céleste', roomLabel: 'Foyer de l’Étage', x: 86.2, z: 1.6, rotationY: -Math.PI * 0.75, reward: 60, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-celeste-north', label: 'Coffre Astral du Planétarium', roomLabel: 'Salon Céleste', x: 59.5, z: -59.5, rotationY: Math.PI * 0.25, reward: 65, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-neon-stage', label: 'Coffre Backstage DJ', roomLabel: 'Salon Néon', x: 86.2, z: -59.5, rotationY: -Math.PI * 0.25, reward: 65, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
  { id: 'hc-hotel-suite', label: 'Coffre de la Suite Impériale', roomLabel: 'Grand Hôtel Caramel', x: -55.2, z: 74.6, rotationY: Math.PI * 0.75, reward: 45, halfW: 0.52, halfD: 0.42, interactRadius: 2.5 },
];

export const PILLAR_POSITIONS: Array<{ x: number; z: number }> = [
  // Salon Central
  { x: -9.2, z: -8.2 },
  { x: 9.2, z: -8.2 },
  { x: -9.2, z: 8.2 },
  { x: 9.2, z: 8.2 },
  // Salon Royal · Ouest
  { x: -26.2, z: -9.2 },
  { x: -38.0, z: -9.2 },
  { x: -26.2, z: 9.2 },
  { x: -38.0, z: 9.2 },
  // Salon Diamant · Est
  { x: 26.2, z: -9.2 },
  { x: 38.0, z: -9.2 },
  { x: 26.2, z: 9.2 },
  { x: 38.0, z: 9.2 },
  // Salon Saphir · NW
  { x: -38.2, z: -31.2 },
  { x: -24.2, z: -31.2 },
  // Salon Rubis · SW
  { x: -38.2, z: 31.2 },
  { x: -24.2, z: 31.2 },
  // Salon Topaze · NE
  { x: 38.2, z: -31.2 },
  { x: 24.2, z: -31.2 },
  // Salon Améthyste · SE
  { x: 38.2, z: 31.2 },
  { x: 24.2, z: 31.2 },
  // Salon Impérial · Nord
  { x: -11.6, z: -25.4 },
  { x: 11.6, z: -25.4 },
  // Salon d'Or · Sanctuaire
  { x: -8.2, z: -55.4 },
  { x: 8.2, z: -55.4 },
  // Salon Émeraude · Sud
  { x: -11.6, z: 25.4 },
  { x: 11.6, z: 25.4 },
];

export const STATIC_OBSTACLES: ObstacleBox[] = [
  ...BOOTHS.map((b) => ({
    id: `booth-${b.id}`,
    x: b.x,
    z: b.z,
    halfW: b.halfW,
    halfD: b.halfD,
  })),
  ...HIDDEN_CHESTS.map((c) => ({
    id: `hidden-${c.id}`,
    x: c.x,
    z: c.z,
    halfW: c.halfW,
    halfD: c.halfD,
  })),
  ...PILLAR_POSITIONS.map((p, idx) => ({
    id: `pillar-${idx}`,
    x: p.x,
    z: p.z,
    halfW: 0.62,
    halfD: 0.62,
  })),
  // Salon Impérial · Nord VIP Candy Bar (left/right side of north passage)
  { id: 'vip-bar-north-w', x: -8.6, z: -35.6, halfW: 2.2, halfD: 0.75 },
  { id: 'vip-bar-north-e', x: 8.6, z: -35.6, halfW: 2.2, halfD: 0.75 },
  // Salon Émeraude · Sud Dual Bars (flanking the Candy City exit)
  { id: 'south-emerald-bar-w', x: -8.2, z: 35.4, halfW: 2.0, halfD: 0.75 },
  { id: 'south-emerald-bar-e', x: 8.2, z: 35.4, halfW: 2.0, halfD: 0.75 },
  // Salon Royal · Ouest Sofa
  { id: 'west-lounge-table', x: -35.8, z: 0, halfW: 0.85, halfD: 1.5 },
  // Salon Diamant · Est Candy Fountain
  { id: 'east-fountain', x: 35.8, z: 0, halfW: 0.95, halfD: 0.95 },

  // --- Dividing & Corridor Solid Walls (every doorway is 8m wide: [-4, 4] or [-36, -28] or [28, 36]) ---
  // Central hall boundaries
  { id: 'wall-wc-n', x: -12, z: -7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-wc-s', x: -12, z: 7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-ec-n', x: 12, z: -7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-ec-s', x: 12, z: 7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-nc-w', x: -8.25, z: -11, halfW: 4.25, halfD: 0.35 },
  { id: 'wall-nc-e', x: 8.25, z: -11, halfW: 4.25, halfD: 0.35 },
  { id: 'wall-sc-w', x: -8.25, z: 11, halfW: 4.25, halfD: 0.35 },
  { id: 'wall-sc-e', x: 8.25, z: 11, halfW: 4.25, halfD: 0.35 },

  // West Wing boundaries (x in [-40, -24], z in [-11, 11]; east door z in [-4,4], N/S doors x in [-36,-28])
  { id: 'wall-ww-n', x: -24, z: -7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-ww-s', x: -24, z: 7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-w-outer', x: -40, z: 0, halfW: 0.35, halfD: 11.4 },
  { id: 'wall-wn-l', x: -38.2, z: -11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-wn-r', x: -25.8, z: -11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-ws-l', x: -38.2, z: 11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-ws-r', x: -25.8, z: 11, halfW: 2.2, halfD: 0.35 },

  // East Wing boundaries (x in [24, 40], z in [-11, 11]; west door z in [-4,4], N/S doors x in [28,36],
  // and NEW east doorway z in [-4,4] leading to the Mezzanine staircase gallery)
  { id: 'wall-ew-n', x: 24, z: -7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-ew-s', x: 24, z: 7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-e-outer-n', x: 40, z: -7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-e-outer-s', x: 40, z: 7.75, halfW: 0.35, halfD: 3.75 },
  { id: 'wall-en-l', x: 25.8, z: -11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-en-r', x: 38.2, z: -11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-es-l', x: 25.8, z: 11, halfW: 2.2, halfD: 0.35 },
  { id: 'wall-es-r', x: 38.2, z: 11, halfW: 2.2, halfD: 0.35 },

  // NW Saphir Salon (x in [-42, -22], z in [-35, -21]; south door x in [-36, -28])
  { id: 'wall-nw-top', x: -32, z: -35, halfW: 10.4, halfD: 0.35 },
  { id: 'wall-nw-l', x: -42, z: -28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-nw-r', x: -22, z: -28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-nw-bl', x: -39.2, z: -21, halfW: 3.2, halfD: 0.35 },
  { id: 'wall-nw-br', x: -24.8, z: -21, halfW: 3.2, halfD: 0.35 },

  // SW Rubis Salon (x in [-42, -22], z in [21, 35]; north door x in [-36, -28])
  { id: 'wall-sw-bot', x: -32, z: 35, halfW: 10.4, halfD: 0.35 },
  { id: 'wall-sw-l', x: -42, z: 28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-sw-r', x: -22, z: 28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-sw-tl', x: -39.2, z: 21, halfW: 3.2, halfD: 0.35 },
  { id: 'wall-sw-tr', x: -24.8, z: 21, halfW: 3.2, halfD: 0.35 },

  // NE Topaze Salon (x in [22, 42], z in [-35, -21]; south door x in [28, 36])
  { id: 'wall-ne-top', x: 32, z: -35, halfW: 10.4, halfD: 0.35 },
  { id: 'wall-ne-l', x: 22, z: -28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-ne-r', x: 42, z: -28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-ne-bl', x: 24.8, z: -21, halfW: 3.2, halfD: 0.35 },
  { id: 'wall-ne-br', x: 39.2, z: -21, halfW: 3.2, halfD: 0.35 },

  // SE Améthyste Salon (x in [22, 42], z in [21, 35]; north door x in [28, 36])
  { id: 'wall-se-bot', x: 32, z: 35, halfW: 10.4, halfD: 0.35 },
  { id: 'wall-se-l', x: 22, z: 28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-se-r', x: 42, z: 28, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-se-tl', x: 24.8, z: 21, halfW: 3.2, halfD: 0.35 },
  { id: 'wall-se-tr', x: 39.2, z: 21, halfW: 3.2, halfD: 0.35 },

  // North Imperial Salon (x in [-14, 14], z in [-37, -23]; N/S doors x in [-4, 4])
  { id: 'wall-nn-l', x: -14, z: -30, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-nn-r', x: 14, z: -30, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-nn-bl', x: -9.2, z: -23, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-nn-br', x: 9.2, z: -23, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-nn-tl', x: -9.2, z: -37, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-nn-tr', x: 9.2, z: -37, halfW: 5.2, halfD: 0.35 },

  // Far-North Sanctuary Salon (x in [-12, 12], z in [-59, -47]; south door x in [-4, 4])
  { id: 'wall-fn-top', x: 0, z: -59, halfW: 12.4, halfD: 0.35 },
  { id: 'wall-fn-l', x: -12, z: -53, halfW: 0.35, halfD: 6.4 },
  { id: 'wall-fn-r', x: 12, z: -53, halfW: 0.35, halfD: 6.4 },
  { id: 'wall-fn-bl', x: -8.2, z: -47, halfW: 4.2, halfD: 0.35 },
  { id: 'wall-fn-br', x: 8.2, z: -47, halfW: 4.2, halfD: 0.35 },

  // South Emerald Salon (x in [-14, 14], z in [23, 37]; N/S doors x in [-4, 4] leading to Candy City)
  { id: 'wall-ss-bot-l', x: -9.2, z: 37, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-ss-bot-r', x: 9.2, z: 37, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-ss-l', x: -14, z: 30, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-ss-r', x: 14, z: 30, halfW: 0.35, halfD: 7.4 },
  { id: 'wall-ss-tl', x: -9.2, z: 23, halfW: 5.2, halfD: 0.35 },
  { id: 'wall-ss-tr', x: 9.2, z: 23, halfW: 5.2, halfD: 0.35 },

  // --- 9 Grand Corridor Side Walls (8m wide) ---
  { id: 'wall-cw-n', x: -18, z: -4.3, halfW: 6.3, halfD: 0.3 },
  { id: 'wall-cw-s', x: -18, z: 4.3, halfW: 6.3, halfD: 0.3 },
  { id: 'wall-ce-n', x: 18, z: -4.3, halfW: 6.3, halfD: 0.3 },
  { id: 'wall-ce-s', x: 18, z: 4.3, halfW: 6.3, halfD: 0.3 },
  { id: 'wall-cn-w', x: -4.3, z: -17, halfW: 0.3, halfD: 6.3 },
  { id: 'wall-cn-e', x: 4.3, z: -17, halfW: 0.3, halfD: 6.3 },
  { id: 'wall-cfn-w', x: -4.3, z: -42, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cfn-e', x: 4.3, z: -42, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cs-w', x: -4.3, z: 17, halfW: 0.3, halfD: 6.3 },
  { id: 'wall-cs-e', x: 4.3, z: 17, halfW: 0.3, halfD: 6.3 },
  { id: 'wall-cnw-l', x: -36.3, z: -16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cnw-r', x: -27.7, z: -16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-csw-l', x: -36.3, z: 16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-csw-r', x: -27.7, z: 16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cne-l', x: 27.7, z: -16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cne-r', x: 36.3, z: -16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cse-l', x: 27.7, z: 16, halfW: 0.3, halfD: 5.3 },
  { id: 'wall-cse-r', x: 36.3, z: 16, halfW: 0.3, halfD: 5.3 },
];
