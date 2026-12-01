import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOPS,
  findNearestShop,
  getPerkLevel,
  getShopItem,
  nextPerkPrice,
  rollTicketOutcome,
  validatePurchase,
} from './shop';

test('shops exist for all four buildings and the VIP desk', () => {
  assert.equal(SHOPS.length, 5);
  const ids = SHOPS.map((s) => s.id);
  for (const expected of ['shop-bakery', 'shop-bank', 'shop-cinema', 'shop-hotel', 'shop-mezzanine']) {
    assert.ok(ids.includes(expected), `missing shop ${expected}`);
  }
  const trefle = SHOPS.flatMap((s) => s.items).filter((i) => i.effect.kind === 'perk' && i.effect.perkId === 'trefle');
  assert.ok(trefle.length >= 2, 'Trèfle Doré vendu dans au moins 2 boutiques');
});

test('perk prices double per level and cap at max level', () => {
  const item = SHOPS.find((s) => s.id === 'shop-bank')!.items[0];
  assert.equal(nextPerkPrice(item, 0), 180);
  assert.equal(nextPerkPrice(item, 1), 360);
  assert.equal(nextPerkPrice(item, 2), 720);

  const maxed = validatePurchase(9999, item, 3);
  assert.equal(maxed.ok, false);
  assert.equal(maxed.reason, 'Niveau maximum déjà atteint');
});

test('validatePurchase blocks insufficient balance and allows exact purchase', () => {
  const item = SHOPS.find((s) => s.id === 'shop-bakery')!.items[0];
  const poor = validatePurchase(10, item, 0);
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'Pas assez de bonbons');
  assert.equal(poor.cost, 35);

  const ok = validatePurchase(35, item, 0);
  assert.equal(ok.ok, true);
  assert.equal(ok.cost, 35);
});

test('cinema lottery ticket rolls only known payouts with correct odds spread', () => {
  const item = getShopItem('shop-cinema', 'ticket-seance')!;
  assert.ok(item);
  const seen = new Set<number>();
  for (let i = 0; i < 400; i++) {
    const out = rollTicketOutcome();
    seen.add(out.payout);
    assert.ok([0, 30, 80, 250].includes(out.payout), `unexpected payout ${out.payout}`);
  }
  assert.ok(seen.has(0) && seen.has(30) && seen.has(80) && seen.has(250), 'les 4 issues doivent apparaître');
});

test('findNearestShop detects shops from inside their building only', () => {
  const bakery = findNearestShop({ x: -25.0, z: 76.0 });
  assert.ok(bakery);
  assert.equal(bakery.shop.id, 'shop-bakery');

  const vip = findNearestShop({ x: 74.8, z: 2.4 });
  assert.ok(vip);
  assert.equal(vip.shop.id, 'shop-mezzanine');

  const none = findNearestShop({ x: 0, z: 78 });
  assert.equal(none, null);
});

test('getPerkLevel floors and defaults to zero', () => {
  assert.equal(getPerkLevel({}, 'trefle'), 0);
  assert.equal(getPerkLevel({ trefle: 2.7 }, 'trefle'), 2);
});
