import { CANDY_STORAGE_KEY, CHESTS_STORAGE_KEY, INITIAL_CANDIES, RESCUE_CANDIES } from './config';

// --- Persistence & Balance Helpers ---

export function loadCandies(storage?: Pick<Storage, 'getItem'>): number {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return INITIAL_CANDIES;
    const raw = store.getItem(CANDY_STORAGE_KEY);
    if (raw === null) return INITIAL_CANDIES;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed) || parsed < 0) return INITIAL_CANDIES;
    return parsed;
  } catch {
    return INITIAL_CANDIES;
  }
}

export function saveCandies(balance: number, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(CANDY_STORAGE_KEY, String(Math.max(0, Math.round(balance))));
  } catch {
    // Ignore storage quota errors
  }
}

export function validateBet(bet: number, balance: number): { valid: boolean; clampedBet: number; reason?: string } {
  if (balance <= 0) {
    return { valid: false, clampedBet: 0, reason: 'Solde insuffisant (0 bonbon).' };
  }
  const intBet = Math.floor(bet);
  if (!Number.isFinite(intBet) || intBet <= 0) {
    return { valid: false, clampedBet: 1, reason: 'La mise doit être d’au moins 1 bonbon.' };
  }
  if (intBet > balance) {
    return { valid: false, clampedBet: balance, reason: 'Pas assez de bonbons pour cette mise.' };
  }
  return { valid: true, clampedBet: intBet };
}

export function applyWagerOutcome(balance: number, bet: number, payout: number): number {
  return Math.max(0, Math.round(balance - bet + payout));
}

export function applyRescueBonus(balance: number, bonusAmount = RESCUE_CANDIES): number {
  if (balance > 0) return balance;
  return bonusAmount;
}

// --- 1. Machine à Sous "Sucre d'Or" ---

export type SlotSymbolId = 'crown' | 'candy' | 'lollipop' | 'chocolate' | 'donut' | 'cupcake';

export interface SlotSymbol {
  id: SlotSymbolId;
  label: string;
  weight: number;
  tripleMultiplier: number;
  color: string;
}

export const SLOT_SYMBOLS: SlotSymbol[] = [
  { id: 'crown', label: 'Couronne', weight: 1, tripleMultiplier: 10, color: '#fbbf24' },
  { id: 'cupcake', label: 'Cupcake', weight: 2, tripleMultiplier: 6, color: '#f472b6' },
  { id: 'lollipop', label: 'Sucette', weight: 3, tripleMultiplier: 5, color: '#fb7185' },
  { id: 'donut', label: 'Donut', weight: 3, tripleMultiplier: 4, color: '#c084fc' },
  { id: 'chocolate', label: 'Chocolat', weight: 4, tripleMultiplier: 3, color: '#d97706' },
  { id: 'candy', label: 'Bonbon', weight: 5, tripleMultiplier: 3, color: '#34d399' },
];

export function pickWeightedSlotSymbol(rand = Math.random()): SlotSymbol {
  const totalWeight = SLOT_SYMBOLS.reduce((sum, s) => sum + s.weight, 0);
  let target = Math.max(0, Math.min(0.999999, rand)) * totalWeight;
  for (const sym of SLOT_SYMBOLS) {
    if (target < sym.weight) return sym;
    target -= sym.weight;
  }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
}

export interface SlotResult {
  reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId];
  multiplier: number;
  payout: number;
  tier: 'jackpot' | 'triple' | 'pair' | 'miss';
  message: string;
}

export function evaluateSlotSpin(reels: [SlotSymbolId, SlotSymbolId, SlotSymbolId], bet: number): SlotResult {
  const [a, b, c] = reels;
  if (a === b && b === c) {
    const sym = SLOT_SYMBOLS.find((s) => s.id === a)!;
    const payout = Math.round(bet * sym.tripleMultiplier);
    return {
      reels,
      multiplier: sym.tripleMultiplier,
      payout,
      tier: a === 'crown' ? 'jackpot' : 'triple',
      message:
        a === 'crown'
          ? `JACKPOT ROYAL ! 3 Couronnes (×${sym.tripleMultiplier})`
          : `Superbe ! 3 × ${sym.label} (×${sym.tripleMultiplier})`,
    };
  }

  if (a === b || b === c || a === c) {
    const pairedId = a === b ? a : b === c ? b : a;
    const mult = pairedId === 'crown' ? 2 : 1.5;
    const payout = Math.max(bet + 1, Math.round(bet * mult));
    const sym = SLOT_SYMBOLS.find((s) => s.id === pairedId)!;
    return {
      reels,
      multiplier: mult,
      payout,
      tier: 'pair',
      message: `Paire de ${sym.label} ! Gain de +${payout - bet} bonbons`,
    };
  }

  return {
    reels,
    multiplier: 0,
    payout: 0,
    tier: 'miss',
    message: 'Pas d’alignement cette fois… Retentez !',
  };
}

// --- 2. Roue de la Fortune "Caramel Royal" ---

export interface WheelSegment {
  id: number;
  label: string;
  multiplier: number;
  color: string;
  textColor: string;
}

export const WHEEL_SEGMENTS: WheelSegment[] = [
  { id: 0, label: '×5', multiplier: 5, color: '#f59e0b', textColor: '#2a0812' },
  { id: 1, label: 'Perdu', multiplier: 0, color: '#3b0a18', textColor: '#fda4af' },
  { id: 2, label: '×1.5', multiplier: 1.5, color: '#be123c', textColor: '#fef3c7' },
  { id: 3, label: '×0.5', multiplier: 0.5, color: '#581c2c', textColor: '#fde68a' },
  { id: 4, label: '×3', multiplier: 3, color: '#d97706', textColor: '#1f060d' },
  { id: 5, label: 'Perdu', multiplier: 0, color: '#2b0712', textColor: '#fda4af' },
  { id: 6, label: '×2', multiplier: 2, color: '#9f1239', textColor: '#fef3c7' },
  { id: 7, label: '×1.2', multiplier: 1.2, color: '#7f1d1d', textColor: '#fde68a' },
];

export interface WheelSpinResult {
  segmentIndex: number;
  segment: WheelSegment;
  payout: number;
  won: boolean;
  message: string;
}

export function evaluateWheelSpin(segmentIndex: number, bet: number): WheelSpinResult {
  const safeIndex = ((segmentIndex % WHEEL_SEGMENTS.length) + WHEEL_SEGMENTS.length) % WHEEL_SEGMENTS.length;
  const segment = WHEEL_SEGMENTS[safeIndex];
  const payout = segment.multiplier > 0 ? Math.max(1, Math.round(bet * segment.multiplier)) : 0;

  if (segment.multiplier >= 1) {
    return {
      segmentIndex: safeIndex,
      segment,
      payout,
      won: true,
      message: `La roue s’arrête sur ${segment.label} ! Vous gagnez ${payout} bonbons.`,
    };
  }

  if (segment.multiplier > 0) {
    return {
      segmentIndex: safeIndex,
      segment,
      payout,
      won: false,
      message: `Demi-mise récupérée (${payout} bonbons).`,
    };
  }

  return {
    segmentIndex: safeIndex,
    segment,
    payout: 0,
    won: false,
    message: 'Case vide ! La maison garde la mise.',
  };
}

// --- 3. Dés Sucrés "Bonbon Dice" ---

export type DiceBetChoice = 'low' | 'seven' | 'high' | 'double';

export interface DiceBetOption {
  choice: DiceBetChoice;
  label: string;
  rule: string;
  multiplier: number;
}

export const DICE_OPTIONS: DiceBetOption[] = [
  { choice: 'low', label: 'Bas (2–6)', rule: 'Somme ≤ 6', multiplier: 2 },
  { choice: 'seven', label: 'Pile 7', rule: 'Somme = 7', multiplier: 4 },
  { choice: 'high', label: 'Haut (8–12)', rule: 'Somme ≥ 8', multiplier: 2 },
  { choice: 'double', label: 'Double', rule: 'Dés identiques', multiplier: 5 },
];

export interface DiceRollResult {
  die1: number;
  die2: number;
  sum: number;
  isDouble: boolean;
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateDiceRoll(die1: number, die2: number, choice: DiceBetChoice, bet: number): DiceRollResult {
  const sum = die1 + die2;
  const isDouble = die1 === die2;
  const option = DICE_OPTIONS.find((o) => o.choice === choice)!;

  let won = false;
  if (choice === 'low') won = sum >= 2 && sum <= 6;
  else if (choice === 'seven') won = sum === 7;
  else if (choice === 'high') won = sum >= 8 && sum <= 12;
  else if (choice === 'double') won = isDouble;

  const payout = won ? Math.round(bet * option.multiplier) : 0;

  return {
    die1,
    die2,
    sum,
    isDouble,
    won,
    payout,
    message: won
      ? `Bravo ! ${die1} + ${die2} = ${sum}${isDouble ? ' (Double !)' : ''} → +${payout} bonbons`
      : `Résultat : ${die1} + ${die2} = ${sum}. Pari « ${option.label} » manqué.`,
  };
}

// --- 4. Memory Gourmand "Praline Memory" ---

export type MemoryCandyId = 'strawberry' | 'mint' | 'caramel' | 'lemon';

export interface MemoryCard {
  uid: number;
  candyId: MemoryCandyId;
  matched: boolean;
}

export const MEMORY_CANDIES: Array<{ id: MemoryCandyId; label: string; bg: string; accent: string }> = [
  { id: 'strawberry', label: 'Fraise', bg: '#881337', accent: '#fb7185' },
  { id: 'mint', label: 'Menthe', bg: '#064e3b', accent: '#34d399' },
  { id: 'caramel', label: 'Caramel', bg: '#78350f', accent: '#fbbf24' },
  { id: 'lemon', label: 'Citron', bg: '#713f12', accent: '#fde047' },
];

export const MEMORY_MAX_MISTAKES = 4;
export const MEMORY_WIN_MULTIPLIER = 2.5;

export function createMemoryDeck(randomFn = Math.random): MemoryCard[] {
  const base: MemoryCandyId[] = [];
  for (const c of MEMORY_CANDIES) {
    base.push(c.id, c.id);
  }
  // Fisher-Yates shuffle
  for (let i = base.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [base[i], base[j]] = [base[j], base[i]];
  }
  return base.map((candyId, uid) => ({ uid, candyId, matched: false }));
}

export function evaluateMemoryWinPayout(bet: number, won: boolean): number {
  if (!won) return 0;
  return Math.max(bet + 1, Math.round(bet * MEMORY_WIN_MULTIPLIER));
}

// --- 5. Blackjack Sucré "Praline 21" ---

export type CardSuit = '♠' | '♥' | '♦' | '♣';

export interface PlayingCard {
  rank: string;
  value: number; // 2..10, 11 for Ace
  suit: CardSuit;
}

const RANKS: Array<{ rank: string; value: number }> = [
  { rank: '2', value: 2 },
  { rank: '3', value: 3 },
  { rank: '4', value: 4 },
  { rank: '5', value: 5 },
  { rank: '6', value: 6 },
  { rank: '7', value: 7 },
  { rank: '8', value: 8 },
  { rank: '9', value: 9 },
  { rank: '10', value: 10 },
  { rank: 'V', value: 10 },
  { rank: 'D', value: 10 },
  { rank: 'R', value: 10 },
  { rank: 'A', value: 11 },
];
const SUITS: CardSuit[] = ['♠', '♥', '♦', '♣'];

export function drawPlayingCard(rand1 = Math.random(), rand2 = Math.random()): PlayingCard {
  const r = RANKS[Math.floor(Math.max(0, Math.min(0.9999, rand1)) * RANKS.length)];
  const suit = SUITS[Math.floor(Math.max(0, Math.min(0.9999, rand2)) * SUITS.length)];
  return { rank: r.rank, value: r.value, suit };
}

export function computeBlackjackTotal(hand: PlayingCard[]): number {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    total += card.value;
    if (card.rank === 'A') aces++;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return total;
}

export interface BlackjackOutcome {
  playerTotal: number;
  dealerTotal: number;
  status: 'blackjack' | 'win' | 'push' | 'lose';
  payout: number;
  message: string;
}

export function evaluateBlackjackOutcome(
  playerHand: PlayingCard[],
  dealerHand: PlayingCard[],
  bet: number,
): BlackjackOutcome {
  const playerTotal = computeBlackjackTotal(playerHand);
  const dealerTotal = computeBlackjackTotal(dealerHand);
  const isNatural = playerHand.length === 2 && playerTotal === 21;

  if (playerTotal > 21) {
    return {
      playerTotal,
      dealerTotal,
      status: 'lose',
      payout: 0,
      message: `Dépassé (${playerTotal}) ! La banque l’emporte.`,
    };
  }
  if (isNatural && dealerTotal !== 21) {
    const payout = Math.round(bet * 2.5);
    return {
      playerTotal,
      dealerTotal,
      status: 'blackjack',
      payout,
      message: `BLACKJACK ROYAL ! Gain de +${payout} bonbons (×2.5)`,
    };
  }
  if (dealerTotal > 21 || playerTotal > dealerTotal) {
    const payout = bet * 2;
    return {
      playerTotal,
      dealerTotal,
      status: 'win',
      payout,
      message: `Vous battez le croupier (${playerTotal} vs ${dealerTotal}) ! +${payout} bonbons`,
    };
  }
  if (playerTotal === dealerTotal) {
    return {
      playerTotal,
      dealerTotal,
      status: 'push',
      payout: bet,
      message: `Égalité (${playerTotal}) — mise remboursée.`,
    };
  }
  return {
    playerTotal,
    dealerTotal,
    status: 'lose',
    payout: 0,
    message: `Le croupier gagne (${dealerTotal} vs ${playerTotal}).`,
  };
}

// --- 6. Roulette "Velours Rubis" ---

export type RouletteChoice = 'red' | 'black' | 'even' | 'odd' | 'zero';

export interface RouletteOption {
  choice: RouletteChoice;
  label: string;
  multiplier: number;
}

export const ROULETTE_OPTIONS: RouletteOption[] = [
  { choice: 'red', label: 'Rouge', multiplier: 2 },
  { choice: 'black', label: 'Noir', multiplier: 2 },
  { choice: 'even', label: 'Pair', multiplier: 2 },
  { choice: 'odd', label: 'Impair', multiplier: 2 },
  { choice: 'zero', label: 'Zéro (0)', multiplier: 12 },
];

const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

export function getRouletteColor(pocket: number): 'green' | 'red' | 'black' {
  if (pocket === 0) return 'green';
  return RED_NUMBERS.has(pocket) ? 'red' : 'black';
}

export interface RouletteResult {
  pocket: number;
  color: 'green' | 'red' | 'black';
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateRouletteSpin(pocket: number, choice: RouletteChoice, bet: number): RouletteResult {
  const safePocket = Math.max(0, Math.min(36, Math.floor(pocket)));
  const color = getRouletteColor(safePocket);
  const opt = ROULETTE_OPTIONS.find((o) => o.choice === choice)!;

  let won = false;
  if (choice === 'zero') won = safePocket === 0;
  else if (choice === 'red') won = color === 'red';
  else if (choice === 'black') won = color === 'black';
  else if (choice === 'even') won = safePocket !== 0 && safePocket % 2 === 0;
  else if (choice === 'odd') won = safePocket % 2 === 1;

  const payout = won ? Math.round(bet * opt.multiplier) : 0;
  const colorLabel = color === 'green' ? 'Vert' : color === 'red' ? 'Rouge' : 'Noir';

  return {
    pocket: safePocket,
    color,
    won,
    payout,
    message: won
      ? `Bille sur le ${safePocket} (${colorLabel}) ! +${payout} bonbons`
      : `Bille sur le ${safePocket} (${colorLabel}). Pari « ${opt.label} » perdu.`,
  };
}

// --- 7. Coffres Mystères "Trésor Guimauve" ---

export interface ChestResult {
  multipliers: [number, number, number];
  pickedIndex: number;
  multiplier: number;
  payout: number;
  won: boolean;
  message: string;
}

export function generateChestMultipliers(randFn = Math.random): [number, number, number] {
  const jackpotRoll = randFn();
  const arr: [number, number, number] = jackpotRoll < 0.25 ? [0, 1.5, 5] : [0, 1.5, 3];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(randFn() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function evaluateChestPick(
  multipliers: [number, number, number],
  pickedIndex: number,
  bet: number,
): ChestResult {
  const idx = Math.max(0, Math.min(2, pickedIndex));
  const multiplier = multipliers[idx];
  const payout = multiplier > 0 ? Math.max(1, Math.round(bet * multiplier)) : 0;
  const won = multiplier > 0;
  return {
    multipliers,
    pickedIndex: idx,
    multiplier,
    payout,
    won,
    message: won
      ? `Coffre ouvert : ×${multiplier} ! Vous remportez ${payout} bonbons.`
      : 'Coffre vide (×0) ! Un autre coffre cachait le trésor.',
  };
}

// --- 8. Carte Royale "Plus ou Moins" ---

export type HiLowGuess = 'higher' | 'lower';

export interface HiLowStepResult {
  nextCard: number;
  outcome: 'win' | 'push' | 'lose';
  nextPot: number;
  message: string;
}

export function evaluateHiLowGuess(
  currentCard: number,
  nextCard: number,
  guess: HiLowGuess,
  currentPot: number,
): HiLowStepResult {
  if (nextCard === currentCard) {
    return {
      nextCard,
      outcome: 'push',
      nextPot: currentPot,
      message: `Même valeur (${nextCard}) — égalité, cagnotte conservée (${currentPot}).`,
    };
  }
  const won =
    (guess === 'higher' && nextCard > currentCard) ||
    (guess === 'lower' && nextCard < currentCard);

  if (won) {
    const nextPot = Math.max(currentPot + 1, Math.round(currentPot * 1.8));
    return {
      nextCard,
      outcome: 'win',
      nextPot,
      message: `Bien vu (${currentCard} → ${nextCard}) ! Cagnotte : ${nextPot} bonbons.`,
    };
  }
  return {
    nextCard,
    outcome: 'lose',
    nextPot: 0,
    message: `Perdu (${currentCard} → ${nextCard}) ! La cagnotte retombe à 0.`,
  };
}

// --- 9. Ticket "Poussière d'Or" (Scratch Card) ---

export type ScratchSymbol = '★' | '♦' | '🍬' | '👑';

export interface ScratchResult {
  cells: [ScratchSymbol, ScratchSymbol, ScratchSymbol];
  multiplier: number;
  payout: number;
  won: boolean;
  message: string;
}

export function drawScratchCells(randFn = Math.random): [ScratchSymbol, ScratchSymbol, ScratchSymbol] {
  const pool: ScratchSymbol[] = ['🍬', '🍬', '🍬', '♦', '♦', '★', '★', '👑'];
  const pick = () => pool[Math.floor(Math.max(0, Math.min(0.9999, randFn())) * pool.length)];
  return [pick(), pick(), pick()];
}

export function evaluateScratchTicket(
  cells: [ScratchSymbol, ScratchSymbol, ScratchSymbol],
  bet: number,
): ScratchResult {
  const [a, b, c] = cells;
  if (a === b && b === c) {
    const mult = a === '👑' ? 8 : a === '★' ? 5 : 3.5;
    const payout = Math.round(bet * mult);
    return {
      cells,
      multiplier: mult,
      payout,
      won: true,
      message: `3 × ${a} ! Ticket gagnant (×${mult}) → +${payout} bonbons !`,
    };
  }
  if (a === b || b === c || a === c) {
    const payout = Math.max(bet + 1, Math.round(bet * 1.4));
    return {
      cells,
      multiplier: 1.4,
      payout,
      won: true,
      message: `2 symboles identiques ! Petit gain de ${payout} bonbons.`,
    };
  }
  return {
    cells,
    multiplier: 0,
    payout: 0,
    won: false,
    message: 'Ticket sans combinaison gagnante… Retentez votre chance !',
  };
}

// --- 10. Bonneteau "Cloches Caramel" (3 Cups) ---

export interface CupsResult {
  winningCup: number;
  pickedCup: number;
  won: boolean;
  payout: number;
  message: string;
}

export const CUPS_MULTIPLIER = 2.8;

export function evaluateCupsPick(winningCup: number, pickedCup: number, bet: number): CupsResult {
  const safeWin = Math.max(0, Math.min(2, winningCup));
  const safePick = Math.max(0, Math.min(2, pickedCup));
  const won = safeWin === safePick;
  const payout = won ? Math.round(bet * CUPS_MULTIPLIER) : 0;
  return {
    winningCup: safeWin,
    pickedCup: safePick,
    won,
    payout,
    message: won
      ? `Bravo ! La perle était bien sous la cloche #${safeWin + 1} → +${payout} bonbons !`
      : `Raté ! La perle se cachait sous la cloche #${safeWin + 1}.`,
  };
}

// --- 11. Loto Sucré "Keno Royal" ---

export interface KenoResult {
  drawnNumbers: [number, number, number];
  matches: number;
  multiplier: number;
  payout: number;
  won: boolean;
  message: string;
}

export function drawKenoNumbers(randFn = Math.random): [number, number, number] {
  const nums = Array.from({ length: 12 }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(randFn() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return [nums[0], nums[1], nums[2]];
}

export function evaluateKenoDraw(
  picked: number[],
  drawn: [number, number, number],
  bet: number,
): KenoResult {
  const drawnSet = new Set(drawn);
  const matches = picked.filter((n) => drawnSet.has(n)).length;
  const mult = matches === 3 ? 10 : matches === 2 ? 3.5 : matches === 1 ? 1.2 : 0;
  const payout = mult > 0 ? Math.max(1, Math.round(bet * mult)) : 0;
  return {
    drawnNumbers: drawn,
    matches,
    multiplier: mult,
    payout,
    won: matches >= 1,
    message:
      matches > 0
        ? `${matches}/3 bon${matches > 1 ? 's' : ''} numéro${matches > 1 ? 's' : ''} (×${mult}) → ${payout} bonbons !`
        : 'Aucun numéro tiré cette fois.',
  };
}

// --- 12. Pièce d'Or "Pile ou Face" ---

export type CoinSide = 'crown' | 'diamond';

export interface CoinFlipResult {
  landed: CoinSide;
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateCoinFlip(choice: CoinSide, landed: CoinSide, bet: number): CoinFlipResult {
  const won = choice === landed;
  const payout = won ? Math.max(bet + 1, Math.round(bet * 1.95)) : 0;
  const label = landed === 'crown' ? 'Couronne' : 'Diamant';
  return {
    landed,
    won,
    payout,
    message: won
      ? `La pièce tombe sur ${label} ! +${payout} bonbons !`
      : `La pièce tombe sur ${label}. Mise perdue.`,
  };
}

// --- 13. Plinko "Cascade Caramel" ---

export const PLINKO_BUCKETS = [6, 3, 1.5, 0.5, 0.2, 0.5, 1.5, 3, 6] as const;

export interface PlinkoDropResult {
  path: number[]; // x offsets in [-4..4] across 8 rows
  bucketIndex: number;
  multiplier: number;
  payout: number;
  won: boolean;
  message: string;
}

export function simulatePlinkoDrop(
  startBias = 0, // -1 (left), 0 (center), 1 (right)
  randFn = Math.random,
): { path: number[]; bucketIndex: number } {
  let pos = Math.max(-1, Math.min(1, startBias)) * 1.0;
  const path: number[] = [pos];
  for (let row = 0; row < 8; row++) {
    const dir = randFn() < 0.5 ? -0.5 : 0.5;
    pos = Math.max(-4, Math.min(4, pos + dir));
    path.push(pos);
  }
  const bucketIndex = Math.max(0, Math.min(PLINKO_BUCKETS.length - 1, Math.round(pos + 4)));
  return { path, bucketIndex };
}

export function evaluatePlinkoDrop(path: number[], bucketIndex: number, bet: number): PlinkoDropResult {
  const safeIdx = Math.max(0, Math.min(PLINKO_BUCKETS.length - 1, bucketIndex));
  const multiplier = PLINKO_BUCKETS[safeIdx];
  const payout = Math.round(bet * multiplier);
  const won = multiplier >= 1;
  return {
    path,
    bucketIndex: safeIdx,
    multiplier,
    payout,
    won,
    message: won
      ? `Bille dans le panier ×${multiplier} ! Vous gagnez ${payout} bonbons.`
      : `Panier ×${multiplier} (${payout} bonbons récupérés).`,
  };
}

// --- 14. Démineur "Pralines Piégées" (Mines 3x3) ---

export const MINES_MULTIPLIERS = [1, 1.3, 1.7, 2.3, 3.2, 4.8, 6.2, 7.5] as const;

export function createMinesBoard(bombCount = 2, randFn = Math.random): boolean[] {
  const cells = Array.from({ length: 9 }, (_, i) => i < bombCount);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(randFn() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return cells;
}

export function computeMinesPayout(bet: number, safeRevealed: number): { multiplier: number; payout: number } {
  const idx = Math.max(0, Math.min(MINES_MULTIPLIERS.length - 1, safeRevealed));
  const multiplier = MINES_MULTIPLIERS[idx];
  const payout = safeRevealed > 0 ? Math.max(bet + 1, Math.round(bet * multiplier)) : 0;
  return { multiplier, payout };
}

// --- 15. Fusée "Sucre Spatial" (Crash) ---

export function generateCrashPoint(randFn = Math.random): number {
  const r = Math.max(0.01, Math.min(0.99, randFn()));
  const raw = 0.96 / (1 - r);
  return Math.max(1.1, Math.min(10.0, Math.round(raw * 100) / 100));
}

export function evaluateCrashCashout(
  crashPoint: number,
  cashoutMultiplier: number,
  bet: number,
): { won: boolean; payout: number; message: string } {
  if (cashoutMultiplier <= crashPoint) {
    const payout = Math.max(bet + 1, Math.round(bet * cashoutMultiplier));
    return {
      won: true,
      payout,
      message: `Éjection réussie à ×${cashoutMultiplier.toFixed(2)} ! +${payout} bonbons !`,
    };
  }
  return {
    won: false,
    payout: 0,
    message: `La fusée a explosé à ×${crashPoint.toFixed(2)} ! Mise perdue.`,
  };
}

// --- 16. Duel "Rocher · Gaufre · Sucre" (RPS) ---

export type RpsMove = 'rock' | 'paper' | 'scissors';

export interface RpsOutcome {
  playerMove: RpsMove;
  dealerMove: RpsMove;
  status: 'win' | 'tie' | 'lose';
  payout: number;
  message: string;
}

export function evaluateRpsDuel(playerMove: RpsMove, dealerMove: RpsMove, bet: number): RpsOutcome {
  if (playerMove === dealerMove) {
    return {
      playerMove,
      dealerMove,
      status: 'tie',
      payout: bet,
      message: 'Égalité parfaite — mise remboursée !',
    };
  }
  const win =
    (playerMove === 'rock' && dealerMove === 'scissors') ||
    (playerMove === 'paper' && dealerMove === 'rock') ||
    (playerMove === 'scissors' && dealerMove === 'paper');

  if (win) {
    const payout = Math.max(bet + 1, Math.round(bet * 2.1));
    return {
      playerMove,
      dealerMove,
      status: 'win',
      payout,
      message: `Victoire du duel (×2.1) ! +${payout} bonbons !`,
    };
  }
  return {
    playerMove,
    dealerMove,
    status: 'lose',
    payout: 0,
    message: 'Le croupier remporte la manche… Retentez !',
  };
}

// --- 17. Tour Impériale "Escaliers d'Or" (4-floor Tower) ---

export const TOWER_MULTIPLIERS = [1.5, 2.5, 4.5, 9] as const;

export function createTowerFloors(randFn = Math.random): number[] {
  // Returns the trapped door index (0..2) for each of the 4 floors
  return Array.from({ length: 4 }, () => Math.floor(Math.max(0, Math.min(0.9999, randFn())) * 3));
}

export function evaluateTowerStep(
  floorTraps: number[],
  floorIndex: number,
  pickedDoor: number,
  bet: number,
): { safe: boolean; multiplier: number; payout: number; completed: boolean } {
  const trap = floorTraps[floorIndex] ?? 0;
  const safe = pickedDoor !== trap;
  if (!safe) {
    return { safe: false, multiplier: 0, payout: 0, completed: false };
  }
  const multiplier = TOWER_MULTIPLIERS[floorIndex] ?? 1.5;
  const payout = Math.max(bet + 1, Math.round(bet * multiplier));
  return {
    safe: true,
    multiplier,
    payout,
    completed: floorIndex >= TOWER_MULTIPLIERS.length - 1,
  };
}

// --- Hidden Treasure Chests Persistence & Rewards ---

export function loadOpenedChests(storage?: Pick<Storage, 'getItem'>): string[] {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return [];
    const raw = store.getItem(CHESTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveOpenedChests(ids: string[], storage?: Pick<Storage, 'setItem'>): void {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return;
    store.setItem(CHESTS_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyHiddenChestReward(balance: number, reward: number): number {
  return Math.max(0, Math.round(balance + Math.max(0, reward)));
}



// --- Bataille « Guerre Sucrée » (Salon Céleste · Mezzanine) ---

export interface WarDuelResult {
  playerCard: PlayingCard;
  dealerCard: PlayingCard;
  status: 'win' | 'lose' | 'tie';
  payout: number;
  message: string;
}

export function evaluateWarDuel(
  playerCard: PlayingCard,
  dealerCard: PlayingCard,
  bet: number,
): WarDuelResult {
  const wager = Math.max(0, Math.round(bet));
  if (playerCard.value > dealerCard.value) {
    return {
      playerCard,
      dealerCard,
      status: 'win',
      payout: wager * 2,
      message: `Votre ${playerCard.rank}${playerCard.suit} domine le ${dealerCard.rank}${dealerCard.suit} du croupier : gain ×2 !`,
    };
  }
  if (playerCard.value < dealerCard.value) {
    return {
      playerCard,
      dealerCard,
      status: 'lose',
      payout: 0,
      message: `Le ${dealerCard.rank}${dealerCard.suit} du croupier écrase votre ${playerCard.rank}${playerCard.suit}... mise perdue.`,
    };
  }
  return {
    playerCard,
    dealerCard,
    status: 'tie',
    payout: wager,
    message: 'Égalité parfaite ! Votre mise vous est rendue (push).',
  };
}

// --- Arcade « Éclair Réflexe » (Salon Céleste · Mezzanine) ---

export const ARCADE_MAX_LEVEL = 5;
/** Largeur (0..1) de la zone dorée par niveau. */
export const ARCADE_ZONE_WIDTHS = [0.22, 0.18, 0.145, 0.11, 0.08];
/** Multiplicateur bancaire atteint après chaque niveau réussi. */
export const ARCADE_LEVEL_MULTIPLIERS = [1.4, 1.8, 2.3, 3.0, 4.0];

export interface ArcadeStopResult {
  level: number; // 1-based
  success: boolean;
  offset: number; // -1..1
  bankedMultiplier: number; // multiplicateur courant après ce stop
}

export function evaluateArcadeStop(level: number, offset: number): ArcadeStopResult {
  const idx = Math.max(0, Math.min(ARCADE_MAX_LEVEL - 1, Math.round(level) - 1));
  const width = ARCADE_ZONE_WIDTHS[idx];
  const success = Math.abs(offset) <= width;
  const bankedMultiplier = success ? ARCADE_LEVEL_MULTIPLIERS[idx] : 0;
  return { level: idx + 1, success, offset, bankedMultiplier };
}

// --- Candy Poker « Main Royale » (Salon Néon · Mezzanine) ---

export type PokerHandRank =
  | 'nothing'
  | 'jacks'
  | 'twopair'
  | 'three'
  | 'straight'
  | 'flush'
  | 'full'
  | 'quad'
  | 'straightflush'
  | 'royal';

export const POKER_PAYOUTS: Array<{ rank: PokerHandRank; label: string; multiplier: number }> = [
  { rank: 'royal', label: 'Quinte Flush Royale', multiplier: 50 },
  { rank: 'straightflush', label: 'Quinte Flush', multiplier: 30 },
  { rank: 'quad', label: 'Carré', multiplier: 14 },
  { rank: 'full', label: 'Full House', multiplier: 9 },
  { rank: 'flush', label: 'Couleur', multiplier: 6 },
  { rank: 'straight', label: 'Suite', multiplier: 4 },
  { rank: 'three', label: 'Brelan', multiplier: 3 },
  { rank: 'twopair', label: 'Double Paire', multiplier: 2 },
  { rank: 'jacks', label: 'Paire (V+)', multiplier: 1.5 },
  { rank: 'nothing', label: 'Rien', multiplier: 0 },
];

export interface PokerHandResult {
  rank: PokerHandRank;
  label: string;
  payout: number;
}


export function evaluatePokerHand(hand: PlayingCard[], bet: number): PokerHandResult {
  const wager = Math.max(0, Math.round(bet));
  const values = hand.map((c) => (c.rank === 'A' ? 14 : c.rank === 'R' ? 13 : c.rank === 'D' ? 12 : c.rank === 'V' ? 11 : c.value)).sort((a, b) => a - b);
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const groups = [...counts.values()].sort((a, b) => b - a);
  const isFlush = hand.every((c) => c.suit === hand[0].suit);

  let isStraight = false;
  let isRoyal = false;
  if (groups[0] === 1 && new Set(values).size === 5) {
    isStraight = values[4] - values[0] === 4;
    if (!isStraight && values.join(',') === '2,3,4,5,14') isStraight = true; // A-2-3-4-5
    isRoyal = values.join(',') === '10,11,12,13,14';
  }

  let rank: PokerHandRank = 'nothing';
  if (isRoyal && isFlush) rank = 'royal';
  else if (isStraight && isFlush) rank = 'straightflush';
  else if (groups[0] === 4) rank = 'quad';
  else if (groups[0] === 3 && groups[1] === 2) rank = 'full';
  else if (isFlush) rank = 'flush';
  else if (isStraight) rank = 'straight';
  else if (groups[0] === 3) rank = 'three';
  else if (groups[0] === 2 && groups[1] === 2) rank = 'twopair';
  else if (groups[0] === 2) {
    const pairValue = [...counts.entries()].find(([, n]) => n === 2)![0];
    rank = pairValue >= 11 ? 'jacks' : 'nothing';
  }

  const entry = POKER_PAYOUTS.find((p) => p.rank === rank)!;
  return { rank, label: entry.label, payout: Math.round(wager * entry.multiplier) };
}

// --- Totalisateur « Pari Sucré » (Pavillon des Paris · Circuit) ---

export interface RaceBetRunner {
  id: string;
  name: string;
  colorCss: string;
  odds: number;
  /** Poids de tirage au sort (proportionnel à la probabilité de gagner). */
  weight: number;
}

export const RACE_BET_RUNNERS: RaceBetRunner[] = [
  { id: 'rb-eclair', name: 'Éclair Framboise', colorCss: '#f43f5e', odds: 2.2, weight: 45 },
  { id: 'rb-tempete', name: 'Tempête Menthe', colorCss: '#10b981', odds: 3.4, weight: 28 },
  { id: 'rb-fleche', name: 'Flèche Citron', colorCss: '#facc15', odds: 4.8, weight: 18 },
  { id: 'rb-comete', name: 'Comète Violette', colorCss: '#c084fc', odds: 7.5, weight: 9 },
];

export function pickRaceBetWinner(rand = Math.random): string {
  const total = RACE_BET_RUNNERS.reduce((sum, r) => sum + r.weight, 0);
  let roll = rand() * total;
  for (const runner of RACE_BET_RUNNERS) {
    roll -= runner.weight;
    if (roll <= 0) return runner.id;
  }
  return RACE_BET_RUNNERS[0].id;
}

export interface RaceBetResult {
  winnerId: string;
  pickedId: string;
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateRaceBet(pickedId: string, winnerId: string, bet: number): RaceBetResult {
  const wager = Math.max(0, Math.round(bet));
  const runner = RACE_BET_RUNNERS.find((r) => r.id === pickedId);
  const won = pickedId === winnerId;
  const payout = won && runner ? Math.round(wager * runner.odds) : 0;
  const winnerName = RACE_BET_RUNNERS.find((r) => r.id === winnerId)?.name ?? winnerId;
  return {
    winnerId,
    pickedId,
    won,
    payout,
    message: won
      ? `${winnerName} s'impose : pari gagnant ×${runner?.odds ?? 1} !`
      : `${winnerName} gagne la course. Votre pari sur ${runner?.name ?? pickedId} est perdu.`,
  };
}

// --- Baccarat « Diamant Céleste » (Salon Céleste · Mezzanine) ---

export type BaccaratBetSide = 'player' | 'banker' | 'tie';

export function baccaratCardPoints(card: PlayingCard): number {
  if (card.rank === 'A') return 1;
  if (card.rank === '10' || card.rank === 'V' || card.rank === 'D' || card.rank === 'R') return 0;
  return card.value % 10;
}

export function baccaratHandScore(cards: PlayingCard[]): number {
  let total = 0;
  for (let i = 0; i < cards.length; i++) {
    total += baccaratCardPoints(cards[i]);
  }
  return total % 10;
}

export interface BaccaratResult {
  playerCards: PlayingCard[];
  bankerCards: PlayingCard[];
  playerScore: number;
  bankerScore: number;
  winner: BaccaratBetSide;
  betSide: BaccaratBetSide;
  payout: number;
  status: 'win' | 'push' | 'lose';
  message: string;
}

export function evaluateBaccarat(
  playerCards: PlayingCard[],
  bankerCards: PlayingCard[],
  betSide: BaccaratBetSide,
  bet: number,
): BaccaratResult {
  const wager = Math.max(0, Math.round(bet));
  const playerScore = baccaratHandScore(playerCards);
  const bankerScore = baccaratHandScore(bankerCards);
  const winner: BaccaratBetSide =
    playerScore > bankerScore ? 'player' : bankerScore > playerScore ? 'banker' : 'tie';

  if (winner === 'tie') {
    if (betSide === 'tie') {
      const payout = Math.round(wager * 8);
      return {
        playerCards,
        bankerCards,
        playerScore,
        bankerScore,
        winner,
        betSide,
        payout,
        status: 'win',
        message: `Égalité parfaite (${playerScore}-${bankerScore}) ! Vous touchez ×8 (${payout} bonbons) !`,
      };
    }
    return {
      playerCards,
      bankerCards,
      playerScore,
      bankerScore,
      winner,
      betSide,
      payout: wager,
      status: 'push',
      message: `Égalité (${playerScore}-${bankerScore}) — votre mise est remboursée.`,
    };
  }

  if (betSide === winner) {
    const mult = winner === 'banker' ? 1.95 : 2;
    const payout = Math.round(wager * mult);
    return {
      playerCards,
      bankerCards,
      playerScore,
      bankerScore,
      winner,
      betSide,
      payout,
      status: 'win',
      message: `${winner === 'player' ? 'Le Joueur' : 'La Banque'} l’emporte (${playerScore} vs ${bankerScore}) : +${payout} bonbons !`,
    };
  }

  return {
    playerCards,
    bankerCards,
    playerScore,
    bankerScore,
    winner,
    betSide,
    payout: 0,
    status: 'lose',
    message: `${winner === 'player' ? 'Le Joueur' : 'La Banque'} gagne (${playerScore} vs ${bankerScore})… retentez !`,
  };
}

// --- Pince Dorée « Attrape-Bonbons » (Salon Néon · Mezzanine) ---

export interface ClawCapsule {
  id: string;
  label: string;
  multiplier: number;
  center: number; // -0.8..0.8
  width: number;
  colorCss: string;
}

export const CLAW_CAPSULES: ClawCapsule[] = [
  { id: 'c-mint', label: 'Bonbon Menthe', multiplier: 1.5, center: -0.68, width: 0.17, colorCss: '#34d399' },
  { id: 'c-ruby', label: 'Sucre Rubis', multiplier: 2.5, center: -0.34, width: 0.14, colorCss: '#fb7185' },
  { id: 'c-crown', label: 'Couronne Diamant', multiplier: 8, center: 0.0, width: 0.08, colorCss: '#fde047' },
  { id: 'c-star', label: 'Étoile Saphir', multiplier: 4, center: 0.34, width: 0.11, colorCss: '#38bdf8' },
  { id: 'c-amethyst', label: 'Gemme Améthyste', multiplier: 2, center: 0.68, width: 0.16, colorCss: '#c084fc' },
];

export interface ClawGrabResult {
  capsule: ClawCapsule | null;
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateClawGrab(clawPos: number, bet: number): ClawGrabResult {
  const wager = Math.max(0, Math.round(bet));
  let matched: ClawCapsule | null = null;
  let bestDelta = Infinity;
  for (let i = 0; i < CLAW_CAPSULES.length; i++) {
    const c = CLAW_CAPSULES[i];
    const delta = Math.abs(clawPos - c.center);
    if (delta <= c.width && delta < bestDelta) {
      bestDelta = delta;
      matched = c;
    }
  }
  if (!matched) {
    return {
      capsule: null,
      won: false,
      payout: 0,
      message: 'La pince a glissé entre deux capsules ! Visez juste au-dessus d’un bonbon.',
    };
  }
  const payout = Math.max(wager + 1, Math.round(wager * matched.multiplier));
  return {
    capsule: matched,
    won: true,
    payout,
    message: `${matched.label} attrapé (×${matched.multiplier}) ! +${payout} bonbons !`,
  };
}

// --- Craps Impérial « Dés d’Or » (Foyer de l’Étage · Mezzanine) ---

export type CrapsBetKind = 'pass' | 'field' | 'craps' | 'exactDouble';

export const CRAPS_OPTIONS: Array<{ kind: CrapsBetKind; label: string; rule: string; multiplier: number }> = [
  { kind: 'pass', label: 'Passe Royale', rule: 'Somme 7 ou 11', multiplier: 2.5 },
  { kind: 'field', label: 'Champ Doré', rule: '2, 3, 4, 9, 10, 11 ou 12', multiplier: 2.1 },
  { kind: 'craps', label: 'Craps Spécial', rule: 'Somme 2, 3 ou 12', multiplier: 5 },
  { kind: 'exactDouble', label: 'Double Impérial', rule: 'Dés identiques', multiplier: 5.5 },
];

export interface CrapsRollResult {
  die1: number;
  die2: number;
  sum: number;
  won: boolean;
  payout: number;
  message: string;
}

export function evaluateCrapsRoll(die1: number, die2: number, kind: CrapsBetKind, bet: number): CrapsRollResult {
  const wager = Math.max(0, Math.round(bet));
  const sum = die1 + die2;
  const opt = CRAPS_OPTIONS.find((o) => o.kind === kind)!;
  let won = false;
  if (kind === 'pass') won = sum === 7 || sum === 11;
  else if (kind === 'field') won = sum === 2 || sum === 3 || sum === 4 || sum === 9 || sum === 10 || sum === 11 || sum === 12;
  else if (kind === 'craps') won = sum === 2 || sum === 3 || sum === 12;
  else if (kind === 'exactDouble') won = die1 === die2;

  const payout = won ? Math.round(wager * opt.multiplier) : 0;
  return {
    die1,
    die2,
    sum,
    won,
    payout,
    message: won
      ? `Lancer ${die1} + ${die2} = ${sum} (${opt.label}) : +${payout} bonbons !`
      : `Lancer ${die1} + ${die2} = ${sum} — la banque ramasse la table.`,
  };
}

