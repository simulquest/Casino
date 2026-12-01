import test from 'node:test';
import assert from 'node:assert/strict';
import { getMinimapRects, worldToMinimap } from './minimap';
import { BOOTHS, HIDDEN_CHESTS, WALKABLE_ZONES, WORLD_MAX_X, WORLD_MIN_X } from './config';

test('worldToMinimap maps center and outer corners accurately within bounds', () => {
  const west = worldToMinimap(WORLD_MIN_X, 0, 152, 172, 8);
  assert.equal(west.x, 8);

  const east = worldToMinimap(WORLD_MAX_X, 0, 152, 172, 8);
  assert.equal(east.x, 144);

  const center = worldToMinimap(0, -11, 152, 172, 8);
  assert.equal(Math.round(center.x), 76);
  assert.equal(Math.round(center.y), 86);
});

test('getMinimapRects returns all 19 connected salons and corridors inside viewport', () => {
  const rects = getMinimapRects(152, 172, 8, WALKABLE_ZONES);
  assert.equal(rects.length, 19);
  for (const r of rects) {
    assert.ok(r.w > 0 && r.h > 0);
    assert.ok(r.x >= 8 && r.y >= 8);
  }
  assert.equal(BOOTHS.length, 24);
  assert.equal(HIDDEN_CHESTS.length, 14);
});
