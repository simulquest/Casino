import { MiniGameId } from './config';

export const PROGRESSION_STORAGE_KEY = 'candy_casino_progression_v1';
export const DAILY_GIFT_COOLDOWN_MS = 12 * 60 * 60 * 1000; // 12h cycle

export interface VipRank {
  id: string;
  title: string;
  minTotalWon: number;
  payoutBonusPct: number;
  color: string;
}

export const VIP_RANKS: VipRank[] = [
  { id: 'visitor', title: 'Visiteur Sucré', minTotalWon: 0, payoutBonusPct: 0, color: '#fda4af' },
  { id: 'praline', title: 'Amateur de Praline', minTotalWon: 80, payoutBonusPct: 5, color: '#fcd34d' },
  { id: 'caramel', title: 'Baron du Caramel', minTotalWon: 250, payoutBonusPct: 10, color: '#fbbf24' },
  { id: 'velvet', title: 'Duc du Velours', minTotalWon: 600, payoutBonusPct: 15, color: '#fb7185' },
  { id: 'diamond', title: 'Prince Diamant', minTotalWon: 1200, payoutBonusPct: 20, color: '#67e8f9' },
  { id: 'emperor', title: 'Empereur Candy', minTotalWon: 2500, payoutBonusPct: 25, color: '#fde047' },
];

export interface OutfitConfig {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  suitHex: number;
  accentHex: number;
  hatHex: number;
  swatchCss: string;
  accentCss: string;
}

export const OUTFITS: OutfitConfig[] = [
  {
    id: 'crimson-baron',
    name: 'Velours Rubis',
    subtitle: 'Tenue classique du Baron',
    cost: 0,
    suitHex: 0x7c0e2b,
    accentHex: 0xf5c451,
    hatHex: 0x1c0810,
    swatchCss: '#7c0e2b',
    accentCss: '#f5c451',
  },
  {
    id: 'sapphire-night',
    name: 'Saphir de Minuit',
    subtitle: 'Costume bleu royal & platine',
    cost: 60,
    suitHex: 0x1e3a8a,
    accentHex: 0x67e8f9,
    hatHex: 0x0f172a,
    swatchCss: '#1e3a8a',
    accentCss: '#67e8f9',
  },
  {
    id: 'emerald-mint',
    name: 'Émeraude Menthe',
    subtitle: 'Smoking du Salon Sud',
    cost: 90,
    suitHex: 0x065f46,
    accentHex: 0xfde047,
    hatHex: 0x022c22,
    swatchCss: '#065f46',
    accentCss: '#fde047',
  },
  {
    id: 'amethyst-duke',
    name: 'Prune Améthyste',
    subtitle: 'Éclat violet des duellistes',
    cost: 130,
    suitHex: 0x581c87,
    accentHex: 0xf472b6,
    hatHex: 0x2e1065,
    swatchCss: '#581c87',
    accentCss: '#f472b6',
  },
  {
    id: 'caramel-dandy',
    name: 'Caramel Doré',
    subtitle: 'Tissu ambré & reflets d’or',
    cost: 180,
    suitHex: 0x92400e,
    accentHex: 0xfef08a,
    hatHex: 0x451a03,
    swatchCss: '#92400e',
    accentCss: '#fef08a',
  },
  {
    id: 'imperial-gold',
    name: 'Or Impérial',
    subtitle: 'Tenue suprême du Sanctuaire',
    cost: 320,
    suitHex: 0xb45309,
    accentHex: 0xffffff,
    hatHex: 0x78350f,
    swatchCss: '#d97706',
    accentCss: '#fde047',
  },
];

export interface QuestDefinition {
  id: string;
  title: string;
  description: string;
  target: number;
  reward: number;
  metric: 'rooms' | 'chests' | 'gamesPlayed' | 'streak' | 'totalWon' | 'pickups' | 'npcs';
}

export const QUEST_DEFINITIONS: QuestDefinition[] = [
  {
    id: 'q-rooms-5',
    title: 'Explorateur Curieux',
    description: 'Visiter 5 salons différents du palais.',
    target: 5,
    reward: 35,
    metric: 'rooms',
  },
  {
    id: 'q-rooms-10',
    title: 'Maître du Palais',
    description: 'Découvrir les 10 salons du Candy Casino.',
    target: 10,
    reward: 100,
    metric: 'rooms',
  },
  {
    id: 'q-games-4',
    title: 'Touche-à-Tout',
    description: 'Jouer à 4 bornes de mini-jeux différentes.',
    target: 4,
    reward: 45,
    metric: 'gamesPlayed',
  },
  {
    id: 'q-games-10',
    title: 'Habitué des Tables',
    description: 'Essayer 10 mini-jeux différents.',
    target: 10,
    reward: 120,
    metric: 'gamesPlayed',
  },
  {
    id: 'q-streak-3',
    title: 'Main Chaude',
    description: 'Réussir une série de 3 victoires consécutives.',
    target: 3,
    reward: 60,
    metric: 'streak',
  },
  {
    id: 'q-chests-3',
    title: 'Chasseur de Trésors',
    description: 'Ouvrir 3 coffres secrets cachés dans le casino.',
    target: 3,
    reward: 50,
    metric: 'chests',
  },
  {
    id: 'q-pickups-5',
    title: 'Récolteur Doré',
    description: 'Ramasser 5 cristaux de sucre dans les couloirs.',
    target: 5,
    reward: 40,
    metric: 'pickups',
  },
  {
    id: 'q-npcs-3',
    title: 'Roi des Mondanités',
    description: 'Discuter avec 3 invités différents du casino.',
    target: 3,
    reward: 35,
    metric: 'npcs',
  },
];

export interface PlayerProgressionState {
  totalWon: number;
  totalRounds: number;
  winStreak: number;
  bestStreak: number;
  biggestWin: number;
  visitedRooms: string[];
  playedGames: MiniGameId[];
  claimedQuests: string[];
  unlockedOutfits: string[];
  equippedOutfitId: string;
  lastDailyGiftAt: number;
  dailyStreak: number;
  pickupsCollected: number;
  talkedNpcs: string[];
  /** Niveaux de bonus permanents achetés en boutique (trefle, coffre...). */
  ownedPerks: Record<string, number>;
}

export function createInitialProgression(): PlayerProgressionState {
  return {
    totalWon: 0,
    totalRounds: 0,
    winStreak: 0,
    bestStreak: 0,
    biggestWin: 0,
    visitedRooms: ['Salon Central'],
    VisitedRoomsFallback: undefined,
    playedGames: [],
    claimedQuests: [],
    unlockedOutfits: ['crimson-baron'],
    equippedOutfitId: 'crimson-baron',
    lastDailyGiftAt: 0,
    dailyStreak: 0,
    pickupsCollected: 0,
    talkedNpcs: [],
    ownedPerks: {},
  } as PlayerProgressionState;
}

export function loadProgression(storage?: Pick<Storage, 'getItem'>): PlayerProgressionState {
  const fallback = createInitialProgression();
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return fallback;
    const raw = store.getItem(PROGRESSION_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProgressionState>;
    return {
      totalWon: typeof parsed.totalWon === 'number' && parsed.totalWon >= 0 ? Math.round(parsed.totalWon) : 0,
      totalRounds: typeof parsed.totalRounds === 'number' && parsed.totalRounds >= 0 ? Math.round(parsed.totalRounds) : 0,
      winStreak: typeof parsed.winStreak === 'number' && parsed.winStreak >= 0 ? Math.round(parsed.winStreak) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? Math.round(parsed.bestStreak) : 0,
      biggestWin: typeof parsed.biggestWin === 'number' && parsed.biggestWin >= 0 ? Math.round(parsed.biggestWin) : 0,
      visitedRooms: Array.isArray(parsed.visitedRooms) && parsed.visitedRooms.length > 0
        ? parsed.visitedRooms.filter((x): x is string => typeof x === 'string')
        : ['Salon Central'],
      playedGames: Array.isArray(parsed.playedGames)
        ? (parsed.playedGames.filter((x): x is MiniGameId => typeof x === 'string'))
        : [],
      claimedQuests: Array.isArray(parsed.claimedQuests)
        ? parsed.claimedQuests.filter((x): x is string => typeof x === 'string')
        : [],
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length > 0
        ? Array.from(new Set(['crimson-baron', ...parsed.unlockedOutfits.filter((x): x is string => typeof x === 'string')]))
        : ['crimson-baron'],
      equippedOutfitId: typeof parsed.equippedOutfitId === 'string' && OUTFITS.some((o) => o.id === parsed.equippedOutfitId)
        ? parsed.equippedOutfitId
        : 'crimson-baron',
      lastDailyGiftAt: typeof parsed.lastDailyGiftAt === 'number' ? parsed.lastDailyGiftAt : 0,
      dailyStreak: typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 0 ? parsed.dailyStreak : 0,
      pickupsCollected: typeof parsed.pickupsCollected === 'number' && parsed.pickupsCollected >= 0 ? parsed.pickupsCollected : 0,
      talkedNpcs: Array.isArray(parsed.talkedNpcs)
        ? parsed.talkedNpcs.filter((x): x is string => typeof x === 'string')
        : [],
      ownedPerks:
        parsed.ownedPerks && typeof parsed.ownedPerks === 'object' && !Array.isArray(parsed.ownedPerks)
          ? Object.fromEntries(
              Object.entries(parsed.ownedPerks as Record<string, unknown>)
                .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] >= 0)
                .map(([k, v]) => [k, Math.floor(v)]),
            )
          : {},
    };
  } catch {
    return fallback;
  }
}

export function saveProgression(state: PlayerProgressionState, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function getVipRank(totalWon: number): { current: VipRank; next: VipRank | null; progressRatio: number } {
  let current = VIP_RANKS[0];
  let next: VipRank | null = null;
  for (let i = 0; i < VIP_RANKS.length; i++) {
    if (totalWon >= VIP_RANKS[i].minTotalWon) {
      current = VIP_RANKS[i];
      next = VIP_RANKS[i + 1] ?? null;
    }
  }
  if (!next) {
    return { current, next: null, progressRatio: 1 };
  }
  const span = Math.max(1, next.minTotalWon - current.minTotalWon);
  const progressRatio = Math.max(0, Math.min(1, (totalWon - current.minTotalWon) / span));
  return { current, next, progressRatio };
}

export function getStreakBonusPct(winStreak: number): number {
  if (winStreak >= 5) return 25;
  if (winStreak >= 3) return 15;
  if (winStreak >= 2) return 8;
  return 0;
}

/**
 * Applies VIP Rank + Win Streak bonuses only on genuine net wins (payout > bet) or full wins.
 */
export function computeBoostedPayout(
  bet: number,
  basePayout: number,
  totalWon: number,
  winStreak: number,
): { finalPayout: number; bonusCandies: number; isWin: boolean; isPush: boolean } {
  if (basePayout <= 0) {
    return { finalPayout: 0, bonusCandies: 0, isWin: false, isPush: false };
  }
  if (basePayout === bet) {
    return { finalPayout: bet, bonusCandies: 0, isWin: false, isPush: true };
  }
  if (basePayout < bet) {
    // Partial refund (e.g. Plinko 0.5x or Wheel 0.5x)
    return { finalPayout: basePayout, bonusCandies: 0, isWin: false, isPush: false };
  }

  const vip = getVipRank(totalWon).current;
  const streakPct = getStreakBonusPct(winStreak);
  const totalPct = vip.payoutBonusPct + streakPct;
  const profit = basePayout - bet;
  const bonusCandies = totalPct > 0 ? Math.max(1, Math.round((profit * totalPct) / 100)) : 0;
  return {
    finalPayout: basePayout + bonusCandies,
    bonusCandies,
    isWin: true,
    isPush: false,
  };
}

export function getQuestProgressValue(
  quest: QuestDefinition,
  prog: PlayerProgressionState,
  openedChestsCount: number,
): number {
  switch (quest.metric) {
    case 'rooms':
      return prog.visitedRooms.filter((r) => r.startsWith('Salon')).length;
    case 'chests':
      return openedChestsCount;
    case 'gamesPlayed':
      return prog.playedGames.length;
    case 'streak':
      return prog.bestStreak;
    case 'totalWon':
      return prog.totalWon;
    case 'pickups':
      return prog.pickupsCollected;
    case 'npcs':
      return prog.talkedNpcs.length;
  }
}

export function isDailyGiftReady(lastClaimAt: number, nowMs = Date.now()): boolean {
  if (lastClaimAt <= 0) return true;
  return nowMs - lastClaimAt >= DAILY_GIFT_COOLDOWN_MS;
}

export function computeDailyGiftReward(dailyStreak: number, totalWon: number): number {
  const vipBonus = getVipRank(totalWon).current.payoutBonusPct;
  const streakPart = Math.min(40, dailyStreak * 10);
  return 40 + streakPart + Math.round(vipBonus * 0.8);
}

export interface NpcDialogueEntry {
  role: string;
  lines: string[];
  tipReward: number;
}

const NPC_DIALOGUES: Record<string, NpcDialogueEntry> = {
  'npc-1': {
    role: 'Chroniqueuse du Salon Central',
    lines: [
      'Bienvenue au Candy Casino ! Saviez-vous que chaque salon cache au moins un coffre secret ?',
      'Maintenez [Maj] pour sprinter dans les grands couloirs, ou appuyez sur [Espace] pour foncer !',
    ],
    tipReward: 10,
  },
  'npc-2': {
    role: 'Expert des Couloirs Ouest',
    lines: [
      'Le Salon Royal abrite la Roulette Velours : le Zéro Doré paie ×12 si la chance vous sourit !',
      'Des cristaux de sucre dorés réapparaissent régulièrement dans les salons.',
    ],
    tipReward: 10,
  },
  'npc-3': {
    role: 'Stratège du Blackjack',
    lines: [
      'Un Blackjack naturel paie ×2.5 ! Surveillez votre série gagnante pour activer le multiplicateur de série.',
    ],
    tipReward: 10,
  },
  'npc-4': {
    role: 'Voyageur du Diamant',
    lines: [
      'À l’Est, la fontaine du Salon Diamant cache un coffre secret tout au fond derrière le bassin !',
    ],
    tipReward: 15,
  },
  'npc-5': {
    role: 'Amateur de Cartes',
    lines: [
      'Au « Plus ou Moins », vous pouvez encaisser votre cagnotte à tout moment avant de prendre trop de risques.',
    ],
    tipReward: 10,
  },
  'npc-6': {
    role: 'Collectionneur de Costumes',
    lines: [
      'Ouvrez le Vestiaire [V] pour changer la couleur de votre smoking et de votre haut-de-forme !',
    ],
    tipReward: 10,
  },
  'npc-7': {
    role: 'Maître de la Roue',
    lines: [
      'Plus votre rang VIP grimpe, plus vos gains nets reçoivent un bonus permanent de la maison !',
    ],
    tipReward: 12,
  },
  'npc-8': {
    role: 'Garde du Couloir Nord',
    lines: [
      'Tout au nord, au-delà du Salon Impérial, se trouve le Sanctuaire d’Or et sa Tour à 4 étages !',
    ],
    tipReward: 15,
  },
  'npc-9': {
    role: 'Détective des Coffres',
    lines: [
      'Regardez toujours derrière les piliers des coins : les coffres secrets brillent d’un halo doré discret.',
    ],
    tipReward: 12,
  },
  'npc-10': {
    role: 'Habitué du Keno',
    lines: [
      'Au Sud, le Salon Émeraude propose le Keno Royal (×10) et le Pile ou Face express !',
    ],
    tipReward: 10,
  },
  'npc-11': {
    role: 'Aventurière Saphir',
    lines: [
      'Le Plinko « Cascade Caramel » au Nord-Ouest offre ×6 sur les paniers extérieurs !',
    ],
    tipReward: 15,
  },
  'npc-12': {
    role: 'Téméraire Rubis',
    lines: [
      'Au Démineur du Salon Rubis, encaisser après 3 pralines sûres reste souvent la meilleure stratégie.',
    ],
    tipReward: 15,
  },
  'npc-13': {
    role: 'Astronome Topaze',
    lines: [
      'La Fusée « Sucre Spatial » peut atteindre ×10, mais gare à l’explosion surprise !',
    ],
    tipReward: 15,
  },
  'npc-14': {
    role: 'Gardien du Sanctuaire',
    lines: [
      'Félicitations pour être arrivé jusqu’au Sanctuaire d’Or ! Un grand coffre de +75 bonbons repose dans l’angle nord-est.',
    ],
    tipReward: 25,
  },
  'npc-15': {
    role: 'Hôtesse de l’Étage',
    lines: [
      'Bienvenue à l’Étage Mezzanine ! Craps Impérial au Foyer, Baccarat & Planétarium au Salon Céleste, Pince Dorée & Club DJ au Salon Néon !',
      'Cherchez bien derrière le planétarium et la scène DJ : de gros coffres y attendent les curieux.',
    ],
    tipReward: 15,
  },
  'npc-16': {
    role: 'Maître Boulanger',
    lines: [
      'Entrez donc à la Pâtisserie Royale ! Nos gâteaux sont cuisinés à la vapeur de caramel depuis trois générations.',
      'Astuce : un cristal doré brille près des tables du fond...',
    ],
    tipReward: 12,
  },
  'npc-17': {
    role: 'Caissier de la Banque',
    lines: [
      'La Banque des Bonbons conserve les coffres des grands gagnants du casino. Le mien déborde de bonbons dorées !',
    ],
    tipReward: 12,
  },
  'npc-18': {
    role: 'Caissière du Cinéma',
    lines: [
      'Ce soir : « Les Bonbons du Ciel » en grande avant-première ! Installez-vous, la séance est offerte aux joueurs VIP.',
    ],
    tipReward: 12,
  },
  'npc-19': {
    role: 'Concierge du Grand Hôtel',
    lines: [
      'Le Grand Hôtel Caramel accueille les grands vainqueurs. Une suite secrète garde un coffre tout près du canapé...',
    ],
    tipReward: 15,
  },
  'npc-20': {
    role: 'Bookmaker du Circuit',
    lines: [
      'Bienvenue au Pavillon des Paris ! Misez sur l’un des 4 coureurs du Totalisateur : les cotes montent jusqu’à ×7.5.',
      'Et si vous voulez passer de spectateur à pilote, une Monoplace Prêtée attend sur la route d’accès !',
    ],
    tipReward: 15,
  },
  'npc-21': {
    role: 'Maître de la Boutique VIP',
    lines: [
      'Bienvenue à la Boutique VIP de l’Étage ! Le Trèfle Doré augmente vos gains de +3% par niveau... pour toujours.',
      'Le Coffre Renforcé bonifie chaque coffre secret de +25% par niveau. Un investissement qui rapporte gros !',
    ],
    tipReward: 15,
  },
  'npc-22': {
    role: 'Reine du Club Néon',
    lines: [
      'Vous avez vu la piste de danse lumineuse et la Pince Dorée ? Attrapez la Couronne Diamant au centre pour rafler ×8 !',
    ],
    tipReward: 15,
  },
  'npc-23': {
    role: 'Astronome du Salon Céleste',
    lines: [
      'Sous notre planétarium doré, le Baccarat « Diamant Céleste » paie ×8 sur l’Égalité et ×2 sur votre main !',
    ],
    tipReward: 15,
  },
  'npc-24': {
    role: 'DJ Bonbon',
    lines: [
      'Le son monte ce soir sur la Mezzanine ! Pensez à jeter un œil juste derrière ma régie côté est, un coffre secret brille !',
    ],
    tipReward: 20,
  },
};

export function getNpcDialogue(npcId: string): NpcDialogueEntry {
  return (
    NPC_DIALOGUES[npcId] ?? {
      role: 'Invité du Palais',
      lines: ['Quelle soirée somptueuse au Candy Casino ! Bonne chance aux bornes !'],
      tipReward: 10,
    }
  );
}
