export type PlayerCarStyle = 'coupe' | 'taxi' | 'sedan' | 'van' | 'supercar' | 'moto';

export interface GarageCarConfig {
  id: string;
  name: string;
  tagline: string;
  style: PlayerCarStyle;
  colorHex: number;
  accentCss: string;
  price: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
  speedRating: number; // 1..5
  handlingRating: number; // 1..5
}

export interface GarageSaveState {
  ownedCarIds: string[];
  selectedCarId: string | null;
}

export const GARAGE_STORAGE_KEY = 'candy_casino_garage_v1';

export const GARAGE_CARS: GarageCarConfig[] = [
  {
    id: 'car-citadine',
    name: 'Mini Bonbon Citadine',
    tagline: 'Compacte, nerveuse et parfaite pour se faufiler en ville.',
    style: 'coupe',
    colorHex: 0xf43f5e,
    accentCss: '#f43f5e',
    price: 150,
    maxSpeed: 15.5,
    accel: 16.0,
    turnSpeed: 3.1,
    speedRating: 3,
    handlingRating: 5,
  },
  {
    id: 'car-taxi',
    name: 'Taxi Caramel Express',
    tagline: 'L’icône jaune des boulevards avec enseigne lumineuse.',
    style: 'taxi',
    colorHex: 0xfacc15,
    accentCss: '#facc15',
    price: 320,
    maxSpeed: 17.5,
    accel: 17.5,
    turnSpeed: 2.95,
    speedRating: 3,
    handlingRating: 4,
  },
  {
    id: 'car-saphir',
    name: 'Berline Saphir VIP',
    tagline: 'Élégance royale, tenue de route feutrée et reprise fluide.',
    style: 'sedan',
    colorHex: 0x3b82f6,
    accentCss: '#3b82f6',
    price: 550,
    maxSpeed: 19.8,
    accel: 19.5,
    turnSpeed: 2.9,
    speedRating: 4,
    handlingRating: 4,
  },
  {
    id: 'car-guimauve',
    name: 'Van Guimauve Turbo',
    tagline: 'Grand gabarit menthe glacée avec turbo boost renforcé.',
    style: 'van',
    colorHex: 0x10b981,
    accentCss: '#10b981',
    price: 800,
    maxSpeed: 21.5,
    accel: 21.0,
    turnSpeed: 2.75,
    speedRating: 4,
    handlingRating: 3,
  },
  {
    id: 'moto-candy',
    name: 'Moto Candy Speedster',
    tagline: 'Légère, foudroyante et taillée pour slalomer sur toutes les routes.',
    style: 'moto',
    colorHex: 0xec4899,
    accentCss: '#ec4899',
    price: 450,
    maxSpeed: 24.0,
    accel: 24.0,
    turnSpeed: 3.8,
    speedRating: 5,
    handlingRating: 5,
  },
  {
    id: 'car-supreme',
    name: 'Bolide Suprême Or',
    tagline: 'Aileron doré, double échappement et vitesse de pointe record.',
    style: 'supercar',
    colorHex: 0xfbbf24,
    accentCss: '#fbbf24',
    price: 1400,
    maxSpeed: 26.0,
    accel: 25.0,
    turnSpeed: 3.3,
    speedRating: 5,
    handlingRating: 5,
  },
];

export function getGarageCarById(carId: string | null | undefined): GarageCarConfig | null {
  if (!carId) return null;
  return GARAGE_CARS.find((c) => c.id === carId) ?? null;
}

export function purchaseGarageCar(
  currentCandies: number,
  ownedCarIds: string[],
  carId: string,
): { ok: boolean; nextCandies: number; nextOwnedCarIds: string[]; car: GarageCarConfig | null; reason?: string } {
  const car = getGarageCarById(carId);
  if (!car) {
    return { ok: false, nextCandies: currentCandies, nextOwnedCarIds: ownedCarIds, car: null, reason: 'Véhicule introuvable' };
  }
  if (ownedCarIds.includes(carId)) {
    return { ok: false, nextCandies: currentCandies, nextOwnedCarIds: ownedCarIds, car, reason: 'Déjà acheté' };
  }
  if (currentCandies < car.price) {
    return {
      ok: false,
      nextCandies: currentCandies,
      nextOwnedCarIds: ownedCarIds,
      car,
      reason: 'Pas assez de bonbons',
    };
  }
  return {
    ok: true,
    nextCandies: currentCandies - car.price,
    nextOwnedCarIds: [...ownedCarIds, carId],
    car,
  };
}

export function loadGarageState(): GarageSaveState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ownedCarIds: [], selectedCarId: null };
    }
    const raw = window.localStorage.getItem(GARAGE_STORAGE_KEY);
    if (!raw) return { ownedCarIds: [], selectedCarId: null };
    const parsed = JSON.parse(raw) as Partial<GarageSaveState>;
    const validIds = new Set(GARAGE_CARS.map((c) => c.id));
    const ownedCarIds = Array.isArray(parsed.ownedCarIds)
      ? parsed.ownedCarIds.filter((id): id is string => typeof id === 'string' && validIds.has(id))
      : [];
    const selectedCarId =
      typeof parsed.selectedCarId === 'string' && ownedCarIds.includes(parsed.selectedCarId)
        ? parsed.selectedCarId
        : ownedCarIds[0] ?? null;
    return { ownedCarIds, selectedCarId };
  } catch {
    return { ownedCarIds: [], selectedCarId: null };
  }
}

export function saveGarageState(state: GarageSaveState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(GARAGE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
