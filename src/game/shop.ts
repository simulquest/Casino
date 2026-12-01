/**
 * Boutiques de Candy City & de l'étage Mezzanine.
 * Chaque bâtiment visitable vend des objets : boosts temporaires (moteur),
 * bonus permanents (progression) et tickets loterie (cinéma).
 */

export type ShopEffect =
  | { kind: 'stamina-refill'; sprintDrainMult: number; seconds: number }
  | { kind: 'dash-cooldown'; mult: number; seconds: number }
  | { kind: 'speed-boost'; mult: number; seconds: number }
  | { kind: 'full-rest'; seconds: number }
  | { kind: 'perk'; perkId: string }
  | { kind: 'lottery' };

export interface ShopItem {
  id: string;
  name: string;
  desc: string;
  price: number;
  effect: ShopEffect;
  /** Niveau maximum (perks empilables uniquement). */
  maxLevel?: number;
}

export interface ShopConfig {
  id: string;
  name: string;
  keeper: string;
  buildingId?: string;
  x: number;
  z: number;
  radius: number;
  accentCss: string;
  items: ShopItem[];
}

export const SHOP_INTERACT_RADIUS = 3.4;

export const SHOPS: ShopConfig[] = [
  {
    id: 'shop-bakery',
    name: 'Pâtisserie Royale',
    keeper: 'Maître Boulanger',
    buildingId: 'bld-bakery',
    x: -25.0,
    z: 76.0,
    radius: SHOP_INTERACT_RADIUS,
    accentCss: '#fb7185',
    items: [
      {
        id: 'conso-croissant',
        name: 'Croissant Doré',
        desc: 'Rend toute votre énergie et réduit la fatigue du sprint de 45% pendant 90 s.',
        price: 35,
        effect: { kind: 'stamina-refill', sprintDrainMult: 0.55, seconds: 90 },
      },
      {
        id: 'conso-cafe',
        name: 'Café Sucré',
        desc: 'Le temps de recharge du Dash est réduit de 45% pendant 120 s.',
        price: 45,
        effect: { kind: 'dash-cooldown', mult: 0.55, seconds: 120 },
      },
      {
        id: 'conso-eclair',
        name: 'Éclair Énergétique',
        desc: 'Vitesse de déplacement à pied +18% pendant 90 s.',
        price: 55,
        effect: { kind: 'speed-boost', mult: 1.18, seconds: 90 },
      },
    ],
  },
  {
    id: 'shop-bank',
    name: 'Banque des Bonbons',
    keeper: 'Baron Cacahuète',
    buildingId: 'bld-bank',
    x: 51.0,
    z: 70.5,
    radius: SHOP_INTERACT_RADIUS,
    accentCss: '#facc15',
    items: [
      {
        id: 'perk-trefle',
        name: 'Trèfle Doré',
        desc: 'Bonus permanent : +3% de gains nets sur tous les jeux, par niveau (max 3).',
        price: 180,
        effect: { kind: 'perk', perkId: 'trefle' },
        maxLevel: 3,
      },
      {
        id: 'perk-coffre',
        name: 'Coffre Renforcé',
        desc: 'Bonus permanent : +25% de bonbons sur chaque coffre secret, par niveau (max 2).',
        price: 260,
        effect: { kind: 'perk', perkId: 'coffre' },
        maxLevel: 2,
      },
    ],
  },
  {
    id: 'shop-cinema',
    name: 'Cinéma Palace',
    keeper: 'Demoiselle Éclaire',
    buildingId: 'bld-cinema',
    x: 22.5,
    z: 75.0,
    radius: SHOP_INTERACT_RADIUS,
    accentCss: '#c084fc',
    items: [
      {
        id: 'ticket-seance',
        name: 'Ticket de Séance',
        desc: 'Assistez au film du soir : 40% de rien, 35% de +30, 20% de +80 et 5% de +250 bonbons !',
        price: 60,
        effect: { kind: 'lottery' },
      },
    ],
  },
  {
    id: 'shop-hotel',
    name: 'Grand Hôtel Caramel',
    keeper: 'Comte Réception',
    buildingId: 'bld-hotel',
    x: -51.0,
    z: 70.5,
    radius: SHOP_INTERACT_RADIUS,
    accentCss: '#f0abfc',
    items: [
      {
        id: 'suite-nuitee',
        name: 'Suite Nuitée',
        desc: 'Nuit de rêve : énergie au maximum, sprint allégé et vitesse +15% pendant 120 s.',
        price: 120,
        effect: { kind: 'full-rest', seconds: 120 },
      },
    ],
  },
  {
    id: 'shop-mezzanine',
    name: 'Boutique VIP de l’Étage',
    keeper: 'Maître VIP',
    x: 74.8,
    z: 2.0,
    radius: SHOP_INTERACT_RADIUS,
    accentCss: '#7dd3fc',
    items: [
      {
        id: 'perk-trefle',
        name: 'Trèfle Doré',
        desc: 'Bonus permanent : +3% de gains nets sur tous les jeux, par niveau (max 3).',
        price: 180,
        effect: { kind: 'perk', perkId: 'trefle' },
        maxLevel: 3,
      },
      {
        id: 'perk-coffre',
        name: 'Coffre Renforcé',
        desc: 'Bonus permanent : +25% de bonbons sur chaque coffre secret, par niveau (max 2).',
        price: 260,
        effect: { kind: 'perk', perkId: 'coffre' },
        maxLevel: 2,
      },
      {
        id: 'conso-champagne',
        name: 'Champagne Pétillant',
        desc: 'Vitesse à pied +18% et Dash plus rapide pendant 120 s. La classe absolue.',
        price: 75,
        effect: { kind: 'speed-boost', mult: 1.18, seconds: 120 },
      },
    ],
  },
];

/** Obstacles de collision pour les comptoirs de boutique (2D XZ). */
export function shopObstacles(): Array<{ id: string; x: number; z: number; halfW: number; halfD: number }> {
  return [
    { id: 'shop-bakery-counter', x: -25.0, z: 74.2, halfW: 1.5, halfD: 0.55 },
    { id: 'shop-cinema-tickets', x: 22.5, z: 73.0, halfW: 1.6, halfD: 0.55 },
  ];
}

export function findNearestShop(pos: { x: number; z: number }): { shop: ShopConfig; dist: number } | null {
  let best: { shop: ShopConfig; dist: number } | null = null;
  for (const shop of SHOPS) {
    const dist = Math.hypot(pos.x - shop.x, pos.z - shop.z);
    if (dist <= shop.radius && (!best || dist < best.dist)) {
      best = { shop, dist };
    }
  }
  return best;
}

export function getShopItem(shopId: string, itemId: string): { shop: ShopConfig; item: ShopItem } | null {
  const shop = SHOPS.find((s) => s.id === shopId);
  if (!shop) return null;
  const item = shop.items.find((i) => i.id === itemId);
  return item ? { shop, item } : null;
}

export function getPerkLevel(ownedPerks: Record<string, number>, perkId: string): number {
  return Math.max(0, Math.floor(ownedPerks[perkId] ?? 0));
}

/** Prix du niveau suivant : double à chaque niveau (180 → 360 → 720). */
export function nextPerkPrice(item: ShopItem, currentLevel: number): number {
  return item.price * Math.pow(2, currentLevel);
}

export interface PurchaseCheck {
  ok: boolean;
  reason?: string;
  cost: number;
}

export function validatePurchase(
  balance: number,
  item: ShopItem,
  currentLevel: number,
): PurchaseCheck {
  if (item.effect.kind === 'perk') {
    const max = item.maxLevel ?? 1;
    if (currentLevel >= max) {
      return { ok: false, reason: 'Niveau maximum déjà atteint', cost: 0 };
    }
  }
  const cost = item.effect.kind === 'perk' ? nextPerkPrice(item, currentLevel) : item.price;
  if (balance < cost) {
    return { ok: false, reason: 'Pas assez de bonbons', cost };
  }
  return { ok: true, cost };
}

export interface LotteryOutcome {
  payout: number;
  label: string;
}

const TICKET_WEIGHTS: Array<{ payout: number; label: string; weight: number }> = [
  { payout: 0, label: 'Le film est un bide total... mise perdue !', weight: 40 },
  { payout: 30, label: 'Bonne comédie ! Le public applaudit : +30', weight: 35 },
  { payout: 80, label: 'Superproduction ! Salles combles : +80', weight: 20 },
  { payout: 250, label: 'OSCARS DU CANDY ! Film culte : +250', weight: 5 },
];

export function rollTicketOutcome(rand = Math.random): LotteryOutcome {
  const total = TICKET_WEIGHTS.reduce((sum, w) => sum + w.weight, 0);
  let roll = rand() * total;
  for (const w of TICKET_WEIGHTS) {
    roll -= w.weight;
    if (roll <= 0) return { payout: w.payout, label: w.label };
  }
  return { payout: TICKET_WEIGHTS[0].payout, label: TICKET_WEIGHTS[0].label };
}
