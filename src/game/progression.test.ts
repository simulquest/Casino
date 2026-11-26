import assert from 'node:assert/strict';
import test from 'node:test';
import {
  OUTFITS,
  QUEST_DEFINITIONS,
  computeBoostedPayout,
  computeDailyGiftReward,
  createInitialProgression,
  getNpcDialogue,
  getQuestProgressValue,
  getStreakBonusPct,
  getVipRank,
  isDailyGiftReady,
  loadProgression,
  saveProgression,
} from './progression';

test('VIP ranks advance based on total candies won', () => {
  assert.equal(getVipRank(0).current.id, 'visitor');
  assert.equal(getVipRank(80).current.id, 'praline');
  assert.equal(getVipRank(250).current.payoutBonusPct, 10);
  assert.equal(getVipRank(3000).next, null);
});

test('VIP and win streak bonuses boost only positive net wins', () => {
  assert.equal(getStreakBonusPct(0), 0);
  assert.equal(getStreakBonusPct(2), 8);
  assert.equal(getStreakBonusPct(3), 15);
  assert.equal(getStreakBonusPct(5), 25);

  const loss = computeBoostedPayout(10, 0, 500, 3);
  assert.equal(loss.finalPayout, 0);
  assert.equal(loss.isWin, false);

  const push = computeBoostedPayout(10, 10, 500, 3);
  assert.equal(push.finalPayout, 10);
  assert.equal(push.isPush, true);

  // At 250 totalWon (+10% VIP) + streak 3 (+15%) = +25% on profit (20 - 10 = 10 -> +3 bonus)
  const win = computeBoostedPayout(10, 20, 250, 3);
  assert.equal(win.isWin, true);
  assert.equal(win.bonusCandies, 3);
  assert.equal(win.finalPayout, 23);
});

test('quests track rooms, chests, games, streak, pickups, and NPCs', () => {
  const prog = createInitialProgression();
  prog.visitedRooms = ['Salon Central', 'Salon Royal · Ouest', 'Salon Diamant · Est', 'Salon Impérial · Nord', 'Salon Émeraude · Sud'];
  prog.playedGames = ['slots', 'wheel', 'dice', 'memory'];
  prog.bestStreak = 3;
  prog.pickupsCollected = 6;
  prog.talkedNpcs = ['npc-1', 'npc-2', 'npc-3'];

  const roomsQuest = QUEST_DEFINITIONS.find((q) => q.id === 'q-rooms-5')!;
  const streakQuest = QUEST_DEFINITIONS.find((q) => q.id === 'q-streak-3')!;
  const chestsQuest = QUEST_DEFINITIONS.find((q) => q.id === 'q-chests-3')!;

  assert.equal(getQuestProgressValue(roomsQuest, prog, 3), 5);
  assert.equal(getQuestProgressValue(streakQuest, prog, 3), 3);
  assert.equal(getQuestProgressValue(chestsQuest, prog, 3), 3);
});

test('daily gift readiness and reward scale cleanly', () => {
  assert.equal(isDailyGiftReady(0, 1000), true);
  assert.equal(isDailyGiftReady(1000, 2000), false);
  assert.equal(isDailyGiftReady(1000, 1000 + 13 * 60 * 60 * 1000), true);
  assert.ok(computeDailyGiftReward(2, 300) > computeDailyGiftReward(0, 0));
});

test('progression persistence round-trips cleanly and exposes outfits + NPC dialogues', () => {
  const map = new Map<string, string>();
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => map.set(k, v),
  };

  const prog = createInitialProgression();
  prog.totalWon = 420;
  prog.equippedOutfitId = OUTFITS[1].id;
  saveProgression(prog, store);

  const loaded = loadProgression(store);
  assert.equal(loaded.totalWon, 420);
  assert.equal(loaded.equippedOutfitId, OUTFITS[1].id);
  assert.ok(loaded.unlockedOutfits.includes('crimson-baron'));
  assert.ok(getNpcDialogue('npc-14').tipReward >= 20);
});
