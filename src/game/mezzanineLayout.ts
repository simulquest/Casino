import { ObstacleBox, WalkableZone } from './config';

/**
 * Étage Mezzanine du Candy Casino — aile Est surélevée (plancher à Y = 4.55).
 * Accessible depuis le Salon Diamant · Est par la « Galerie Montante » puis le
 * « Grand Escalier Doré ». Trois espaces : Foyer (sud), Salon Céleste (ouest)
 * et Salon Néon (est).
 */

export const MEZZANINE_FLOOR_Y = 4.55;

/** Galerie couverte reliant le Salon Diamant (porte Est x=40) au pied de l'escalier. */
export const MEZZ_CORRIDOR = { minX: 40.0, maxX: 48.2, minZ: -4.0, maxZ: 4.0 };

/** Escalier montant : rampe Y de 0 → MEZZANINE_FLOOR_Y entre x 48.2 et 57.8. */
export const STAIRS = { minX: 48.2, maxX: 57.8, minZ: -3.0, maxZ: 3.0 };

/** Plateau de l'étage. */
export const MEZZANINE_DECK = { minX: 57.8, maxX: 88.0, minZ: -62.0, maxZ: 4.0 };

export const MEZZ_ZONE_FOYER: WalkableZone = {
  id: 'mezz-foyer',
  label: 'Foyer de l’Étage',
  minX: 58.0,
  maxX: 87.6,
  minZ: -9.6,
  maxZ: 3.5,
};

export const MEZZ_ZONE_CELESTE: WalkableZone = {
  id: 'mezz-celeste',
  label: 'Salon Céleste',
  minX: 58.0,
  maxX: 72.9,
  minZ: -61.5,
  maxZ: -9.6,
};

export const MEZZ_ZONE_NEON: WalkableZone = {
  id: 'mezz-neon',
  label: 'Salon Néon',
  minX: 72.5,
  maxX: 87.6,
  minZ: -61.5,
  maxZ: -9.6,
};

export const MEZZ_ZONE_CORRIDOR: WalkableZone = {
  id: 'mezz-corridor',
  label: 'Galerie Montante',
  minX: 40.3,
  maxX: 48.9,
  minZ: -3.6,
  maxZ: 3.6,
};

export const MEZZ_ZONE_STAIRS: WalkableZone = {
  id: 'mezz-stairs',
  label: 'Grand Escalier Doré',
  minX: 48.3,
  maxX: 58.4,
  minZ: -2.9,
  maxZ: 2.9,
};

export const MEZZANINE_WALKABLE_ZONES: WalkableZone[] = [
  MEZZ_ZONE_CORRIDOR,
  MEZZ_ZONE_STAIRS,
  MEZZ_ZONE_FOYER,
  MEZZ_ZONE_CELESTE,
  MEZZ_ZONE_NEON,
];

/** Murs, cloisons et mobilier fixes de l'étage (collisions 2D XZ). */
export const MEZZANINE_OBSTACLES: ObstacleBox[] = [
  // Galerie Montante (murs nord/sud)
  { id: 'mezz-corridor-wall-n', x: 44.1, z: -4.3, halfW: 4.4, halfD: 0.32 },
  { id: 'mezz-corridor-wall-s', x: 44.1, z: 4.3, halfW: 4.4, halfD: 0.32 },
  // Rampe d'escalier (murs nord/sud bas)
  { id: 'mezz-stairs-wall-n', x: 53.0, z: -3.45, halfW: 4.9, halfD: 0.3 },
  { id: 'mezz-stairs-wall-s', x: 53.0, z: 3.45, halfW: 4.9, halfD: 0.3 },
  // Périmètre de l'étage (porte Ouest z [-3.2, 3.2] côté escalier)
  { id: 'mezz-wall-west', x: 57.8, z: -32.6, halfW: 0.35, halfD: 29.4 },
  { id: 'mezz-wall-east', x: 88.0, z: -29.0, halfW: 0.35, halfD: 33.0 },
  { id: 'mezz-wall-north', x: 72.9, z: -62.0, halfW: 15.1, halfD: 0.35 },
  { id: 'mezz-wall-south', x: 72.9, z: 4.0, halfW: 15.1, halfD: 0.35 },
  // Cloison Céleste / Néon avec porte 8m z [-32, -24]
  { id: 'mezz-divider-n', x: 72.5, z: -47.0, halfW: 0.35, halfD: 15.0 },
  { id: 'mezz-divider-s', x: 72.5, z: -17.0, halfW: 0.35, halfD: 7.0 },
  // Mobilier du Foyer
  { id: 'mezz-foyer-sofa', x: 62.5, z: 2.9, halfW: 1.75, halfD: 0.65 },
  { id: 'mezz-foyer-bar', x: 79.5, z: 2.7, halfW: 2.3, halfD: 0.72 },
  { id: 'mezz-foyer-fountain', x: 70.0, z: -6.2, halfW: 0.95, halfD: 0.95 },
  // Boutique VIP de l'étage
  { id: 'mezz-vip-desk', x: 74.8, z: 2.0, halfW: 1.0, halfD: 0.5 },
  // Décor du Foyer : piano & salon lounge
  { id: 'mezz-piano', x: 85.6, z: -7.4, halfW: 1.55, halfD: 1.05 },
  { id: 'mezz-lounge-sofa2', x: 76.0, z: -7.3, halfW: 1.6, halfD: 0.65 },
  { id: 'mezz-lounge-table', x: 76.0, z: -5.6, halfW: 0.68, halfD: 0.68 },
  // Salon Céleste : tables de jeu, vitrine trophées & banquette
  { id: 'mezz-cardtable-1', x: 60.4, z: -22.5, halfW: 0.95, halfD: 0.95 },
  { id: 'mezz-cardtable-2', x: 69.8, z: -42.0, halfW: 0.95, halfD: 0.95 },
  { id: 'mezz-celeste-trophy', x: 59.8, z: -38.5, halfW: 0.65, halfD: 1.05 },
  { id: 'mezz-celeste-sofa', x: 69.6, z: -13.0, halfW: 0.75, halfD: 1.45 },
  // Salon Néon : rangée d'arcades, scène DJ & tables cocktail
  { id: 'mezz-slotcab-1', x: 86.5, z: -18.0, halfW: 0.55, halfD: 0.6 },
  { id: 'mezz-slotcab-2', x: 86.5, z: -23.0, halfW: 0.55, halfD: 0.6 },
  { id: 'mezz-slotcab-3', x: 86.5, z: -35.0, halfW: 0.55, halfD: 0.6 },
  { id: 'mezz-slotcab-4', x: 86.5, z: -40.0, halfW: 0.55, halfD: 0.6 },
  { id: 'mezz-neon-dj', x: 80.2, z: -58.6, halfW: 3.2, halfD: 1.35 },
  { id: 'mezz-neon-table-1', x: 75.6, z: -17.0, halfW: 0.65, halfD: 0.65 },
  { id: 'mezz-neon-table-2', x: 75.6, z: -49.5, halfW: 0.65, halfD: 0.65 },
];

/** Hauteur du sol (Y) à la position XZ donnée dans le secteur mezzanine, ou null si hors zone. */
export function getMezzanineGroundY(x: number, z: number): number | null {
  // Galerie Montante : rez-de-chaussée
  if (x >= MEZZ_CORRIDOR.minX && x <= MEZZ_CORRIDOR.maxX && z >= MEZZ_CORRIDOR.minZ && z <= MEZZ_CORRIDOR.maxZ) {
    return 0.02;
  }
  // Grand Escalier : rampe régulière
  if (x >= STAIRS.minX && x <= STAIRS.maxX && z >= STAIRS.minZ - 0.4 && z <= STAIRS.maxZ + 0.4) {
    const t = Math.min(1, Math.max(0, (x - STAIRS.minX) / (STAIRS.maxX - STAIRS.minX)));
    return t * MEZZANINE_FLOOR_Y;
  }
  // Plateau de l'étage
  if (x >= MEZZANINE_DECK.minX && x <= MEZZANINE_DECK.maxX && z >= MEZZANINE_DECK.minZ && z <= MEZZANINE_DECK.maxZ) {
    return MEZZANINE_FLOOR_Y;
  }
  return null;
}

export function isInMezzanineRegion(x: number, z: number): boolean {
  return x >= MEZZ_CORRIDOR.minX && x <= MEZZANINE_DECK.maxX && z >= MEZZANINE_DECK.minZ && z <= MEZZANINE_DECK.maxZ;
}

export function isOnMezzanineDeck(x: number, z: number): boolean {
  return x >= MEZZANINE_DECK.minX && x <= MEZZANINE_DECK.maxX && z >= MEZZANINE_DECK.minZ && z <= MEZZANINE_DECK.maxZ;
}
