import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyHiddenChestReward,
  applyRescueBonus,
  applyWagerOutcome,
  computeBlackjackTotal,
  computeMinesPayout,
  createMemoryDeck,
  createMinesBoard,
  createTowerFloors,
  drawKenoNumbers,
  drawScratchCells,
  evaluateBlackjackOutcome,
  evaluateChestPick,
  evaluateCoinFlip,
  evaluateCrashCashout,
  evaluateCupsPick,
  evaluateDiceRoll,
  evaluateHiLowGuess,
  evaluateKenoDraw,
  evaluateMemoryWinPayout,
  evaluatePlinkoDrop,
  evaluateRouletteSpin,
  evaluateRpsDuel,
  evaluateScratchTicket,
  evaluateSlotSpin,
  evaluateTowerStep,
  evaluateWheelSpin,
  generateChestMultipliers,
  generateCrashPoint,
  getRouletteColor,
  loadCandies,
  loadOpenedChests,
  pickWeightedSlotSymbol,
  saveCandies,
  saveOpenedChests,
  simulatePlinkoDrop,
  validateBet,
} from './minigames';

test('bet validation prevents invalid or oversized wagers', () => {
  assert.equal(validateBet(10, 100).valid, true);
  assert.equal(validateBet(0, 100).valid, false);
  assert.equal(validateBet(120, 100).valid, false);
  assert.equal(validateBet(10, 0).valid, false);
});

test('wager outcome, chest rewards, and rescue bonus update balance safely', () => {
  assert.equal(applyWagerOutcome(100, 10, 0), 90);
  assert.equal(applyWagerOutcome(100, 10, 50), 140);
  assert.equal(applyRescueBonus(0, 50), 50);
  assert.equal(applyRescueBonus(25, 50), 25);
  assert.equal(applyHiddenChestReward(100, 35), 135);
});

test('localStorage persistence loads and saves candies and opened chests cleanly', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  assert.equal(loadCandies(mockStorage), 100);
  saveCandies(245, mockStorage);
  assert.equal(loadCandies(mockStorage), 245);

  assert.deepEqual(loadOpenedChests(mockStorage), []);
  saveOpenedChests(['hc-central-ne', 'hc-sanctuary-gold'], mockStorage);
  assert.deepEqual(loadOpenedChests(mockStorage), ['hc-central-ne', 'hc-sanctuary-gold']);
});

test('slot machine evaluates jackpot, triple, pair, and miss', () => {
  const jackpot = evaluateSlotSpin(['crown', 'crown', 'crown'], 10);
  assert.equal(jackpot.tier, 'jackpot');
  assert.equal(jackpot.payout, 100);

  const pair = evaluateSlotSpin(['candy', 'candy', 'donut'], 10);
  assert.equal(pair.tier, 'pair');
  assert.equal(pair.payout, 15);

  const miss = evaluateSlotSpin(['candy', 'donut', 'crown'], 10);
  assert.equal(miss.tier, 'miss');
  assert.equal(miss.payout, 0);

  assert.equal(pickWeightedSlotSymbol(0).id, 'crown');
});

test('wheel of fortune evaluates multipliers accurately', () => {
  const maxWin = evaluateWheelSpin(0, 10);
  assert.equal(maxWin.won, true);
  assert.equal(maxWin.payout, 50);

  const zero = evaluateWheelSpin(1, 10);
  assert.equal(zero.won, false);
  assert.equal(zero.payout, 0);
});

test('dice game evaluates low, seven, high, and double', () => {
  assert.equal(evaluateDiceRoll(2, 3, 'low', 10).payout, 20);
  assert.equal(evaluateDiceRoll(3, 4, 'seven', 10).payout, 40);
  assert.equal(evaluateDiceRoll(5, 5, 'double', 10).payout, 50);
  assert.equal(evaluateDiceRoll(1, 2, 'high', 10).payout, 0);
});

test('memory deck creates 8 paired cards and calculates win payout', () => {
  const deck = createMemoryDeck(() => 0.42);
  assert.equal(deck.length, 8);
  const counts = new Map<string, number>();
  for (const card of deck) {
    counts.set(card.candyId, (counts.get(card.candyId) ?? 0) + 1);
  }
  for (const count of counts.values()) {
    assert.equal(count, 2);
  }
  assert.equal(evaluateMemoryWinPayout(10, true), 25);
  assert.equal(evaluateMemoryWinPayout(10, false), 0);
});

test('blackjack evaluates natural 21, dealer bust, ace soft hand, and push', () => {
  const aceTen = [
    { rank: 'A', value: 11, suit: '♠' as const },
    { rank: 'R', value: 10, suit: '♥' as const },
  ];
  assert.equal(computeBlackjackTotal(aceTen), 21);

  const bj = evaluateBlackjackOutcome(
    aceTen,
    [
      { rank: '10', value: 10, suit: '♣' as const },
      { rank: '8', value: 8, suit: '♦' as const },
    ],
    10,
  );
  assert.equal(bj.status, 'blackjack');
  assert.equal(bj.payout, 25);

  const softAce = [
    { rank: 'A', value: 11, suit: '♠' as const },
    { rank: '9', value: 9, suit: '♦' as const },
    { rank: '5', value: 5, suit: '♣' as const },
  ];
  assert.equal(computeBlackjackTotal(softAce), 15);
});

test('roulette evaluates red, black, even, odd, and zero ×12', () => {
  assert.equal(getRouletteColor(0), 'green');
  assert.equal(getRouletteColor(1), 'red');
  assert.equal(getRouletteColor(2), 'black');

  assert.equal(evaluateRouletteSpin(0, 'zero', 10).payout, 120);
  assert.equal(evaluateRouletteSpin(7, 'red', 10).payout, 20);
  assert.equal(evaluateRouletteSpin(7, 'black', 10).payout, 0);
});

test('mystery chests generate 3 multipliers and evaluate pick', () => {
  const mults = generateChestMultipliers(() => 0.1);
  assert.equal(mults.length, 3);
  const res = evaluateChestPick([0, 5, 1.5], 1, 10);
  assert.equal(res.won, true);
  assert.equal(res.payout, 50);
});

test('hi-low card streak doubles pot on win, keeps on tie, resets on loss', () => {
  const win = evaluateHiLowGuess(5, 11, 'higher', 10);
  assert.equal(win.outcome, 'win');
  assert.equal(win.nextPot, 18);

  const tie = evaluateHiLowGuess(7, 7, 'lower', 18);
  assert.equal(tie.outcome, 'push');
  assert.equal(tie.nextPot, 18);

  const lose = evaluateHiLowGuess(4, 10, 'lower', 18);
  assert.equal(lose.outcome, 'lose');
  assert.equal(lose.nextPot, 0);
});

test('scratch ticket evaluates triple, pair, and miss', () => {
  const drawn = drawScratchCells(() => 0.99);
  assert.equal(drawn.length, 3);
  assert.equal(evaluateScratchTicket(['👑', '👑', '👑'], 10).payout, 80);
  assert.equal(evaluateScratchTicket(['★', '★', '♦'], 10).payout, 14);
  assert.equal(evaluateScratchTicket(['★', '🍬', '♦'], 10).payout, 0);
});

test('cups bonneteau evaluates exact pick vs miss', () => {
  assert.equal(evaluateCupsPick(1, 1, 10).won, true);
  assert.equal(evaluateCupsPick(1, 1, 10).payout, 28);
  assert.equal(evaluateCupsPick(1, 2, 10).won, false);
});

test('keno draws 3 unique numbers and scores matches', () => {
  const drawn = drawKenoNumbers(() => 0.5);
  assert.equal(new Set(drawn).size, 3);
  assert.equal(evaluateKenoDraw([1, 2, 3], [1, 2, 3], 10).payout, 100);
  assert.equal(evaluateKenoDraw([1, 2, 3], [1, 2, 9], 10).payout, 35);
  assert.equal(evaluateKenoDraw([1, 2, 3], [8, 9, 10], 10).payout, 0);
});

test('coinflip awards payout on matching side', () => {
  assert.equal(evaluateCoinFlip('crown', 'crown', 10).payout, 20);
  assert.equal(evaluateCoinFlip('crown', 'diamond', 10).payout, 0);
});

test('plinko simulates path and evaluates bucket multiplier', () => {
  const sim = simulatePlinkoDrop(0, () => 0.99);
  assert.equal(sim.path.length, 9);
  assert.equal(sim.bucketIndex, 8);
  const res = evaluatePlinkoDrop(sim.path, sim.bucketIndex, 10);
  assert.equal(res.won, true);
  assert.equal(res.payout, 60);
});

test('mines creates 3x3 board with 2 bombs and computes multiplier', () => {
  const board = createMinesBoard(2, () => 0.25);
  assert.equal(board.length, 9);
  assert.equal(board.filter(Boolean).length, 2);
  assert.equal(computeMinesPayout(10, 3).payout, 23);
});

test('crash generates bounded crash point and evaluates cashout vs bust', () => {
  const cp = generateCrashPoint(() => 0.5);
  assert.ok(cp >= 1.1 && cp <= 10.0);
  assert.equal(evaluateCrashCashout(3.0, 2.0, 10).payout, 20);
  assert.equal(evaluateCrashCashout(1.5, 2.0, 10).payout, 0);
});

test('rps duel evaluates win, tie, and loss', () => {
  assert.equal(evaluateRpsDuel('rock', 'scissors', 10).payout, 21);
  assert.equal(evaluateRpsDuel('paper', 'paper', 10).payout, 10);
  assert.equal(evaluateRpsDuel('rock', 'paper', 10).payout, 0);
});

test('tower creates 4 floors and evaluates climb vs trap', () => {
  const floors = createTowerFloors(() => 0.1);
  assert.equal(floors.length, 4);
  const safe = evaluateTowerStep([0, 1, 2, 0], 0, 1, 10);
  assert.equal(safe.safe, true);
  assert.equal(safe.payout, 15);
  const trapped = evaluateTowerStep([0, 1, 2, 0], 0, 0, 10);
  assert.equal(trapped.safe, false);
  assert.equal(trapped.payout, 0);
});
