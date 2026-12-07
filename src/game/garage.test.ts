import assert from 'node:assert/strict';
import test from 'node:test';
import { GARAGE_CARS, getGarageCarById, purchaseGarageCar } from './garage';

test('garage catalog contains 6 unique vehicles with valid prices and driving stats', () => {
  assert.equal(GARAGE_CARS.length, 6);
  const ids = new Set<string>();
  for (const car of GARAGE_CARS) {
    assert.ok(!ids.has(car.id));
    ids.add(car.id);
    assert.ok(car.price > 0);
    assert.ok(car.maxSpeed >= 15);
    assert.ok(car.turnSpeed > 2);
  }
});

test('purchaseGarageCar validates balance, prevents duplicate buys, and deducts candies', () => {
  const cheap = GARAGE_CARS[0];
  const denied = purchaseGarageCar(cheap.price - 10, [], cheap.id);
  assert.equal(denied.ok, false);
  assert.equal(denied.nextCandies, cheap.price - 10);
  assert.deepEqual(denied.nextOwnedCarIds, []);

  const bought = purchaseGarageCar(500, [], cheap.id);
  assert.equal(bought.ok, true);
  assert.equal(bought.nextCandies, 500 - cheap.price);
  assert.deepEqual(bought.nextOwnedCarIds, [cheap.id]);
  assert.equal(getGarageCarById(cheap.id)?.name, cheap.name);

  const dup = purchaseGarageCar(bought.nextCandies, bought.nextOwnedCarIds, cheap.id);
  assert.equal(dup.ok, false);
  assert.equal(dup.nextCandies, bought.nextCandies);
});
