import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CameraBlocker,
  computeMaxUnobstructedT,
  createCameraRigState,
  getCameraCeilingAt,
  intersectSegmentAABB,
  isArchitecturalCameraBlockerId,
  stepSpringArmCamera,
} from './cameraSystem';
import { CAMERA_BLOCKERS } from './collision';
import { MEZZANINE_FLOOR_Y } from './mezzanineLayout';
import { getGroundYAt } from './worldGround';

test('isArchitecturalCameraBlockerId keeps walls and ignores furniture, booths, trees, and barriers', () => {
  assert.equal(isArchitecturalCameraBlockerId('wall-wc-n'), true);
  assert.equal(isArchitecturalCameraBlockerId('mezz-wall-east'), true);
  assert.equal(isArchitecturalCameraBlockerId('mezz-divider-n'), true);
  assert.equal(isArchitecturalCameraBlockerId('mezz-stairs-wall-n'), true);
  assert.equal(isArchitecturalCameraBlockerId('pav-wall-n'), true);
  assert.equal(isArchitecturalCameraBlockerId('bld-bakery-wall-n'), true);
  assert.equal(isArchitecturalCameraBlockerId('garage-wall-back'), true);

  assert.equal(isArchitecturalCameraBlockerId('booth-slots'), false);
  assert.equal(isArchitecturalCameraBlockerId('hidden-hc-central-ne'), false);
  assert.equal(isArchitecturalCameraBlockerId('pillar-0'), false);
  assert.equal(isArchitecturalCameraBlockerId('mezz-foyer-sofa'), false);
  assert.equal(isArchitecturalCameraBlockerId('mezz-piano'), false);
  assert.equal(isArchitecturalCameraBlockerId('mezz-cardtable-1'), false);
  assert.equal(isArchitecturalCameraBlockerId('mezz-slotcab-1'), false);
  assert.equal(isArchitecturalCameraBlockerId('city-tree-0'), false);
  assert.equal(isArchitecturalCameraBlockerId('city-lamp-0'), false);
  assert.equal(isArchitecturalCameraBlockerId('track-bar-outer-0'), false);
});

test('intersectSegmentAABB detects wall hit and ignores rays passing over low walls', () => {
  const wall: CameraBlocker = { x: 12, z: 0, halfW: 0.35, halfD: 4, y0: 0, h: 7.6 };
  const hitT = intersectSegmentAABB(8, 1.5, 0, 16, 3.0, 0, wall, 0.32);
  assert.ok(hitT !== null && hitT > 0.35 && hitT < 0.55, `expected wall intersection around t=0.45, got ${hitT}`);

  // Ray passing completely over a 2m divider
  const lowWall: CameraBlocker = { x: 12, z: 0, halfW: 0.35, halfD: 4, y0: 0, h: 2.0 };
  const missT = intersectSegmentAABB(8, 3.2, 0, 16, 4.0, 0, lowWall, 0.32);
  assert.equal(missT, null);
});

test('CAMERA_BLOCKERS includes mezzanine deck slab and pulls camera in when occluded', () => {
  const hasDeckSlab = CAMERA_BLOCKERS.some((b) => b.id === 'arch-mezz-deck-slab');
  assert.equal(hasDeckSlab, true);

  const hasBooth = CAMERA_BLOCKERS.some((b) => b.id?.startsWith('booth-'));
  assert.equal(hasBooth, false);

  const wall: CameraBlocker = { x: 40, z: -7, halfW: 0.35, halfD: 4, y0: 0, h: 7.6 };
  const t = computeMaxUnobstructedT(36, 1.4, -7, 45, 4.0, -7, [wall], 1.65, 0.36);
  assert.ok(t < 0.55, `expected pullback before x=40 wall, got t=${t}`);
});

test('stepSpringArmCamera smoothly follows stairs elevation without sudden jump onto mezzanine', () => {
  const rig = createCameraRigState(48.2, 0, 0);
  let prevY = -Infinity;

  // Walk from stair foot (x=48.2) across deck threshold (x=60.0) in small frames
  for (let i = 0; i <= 40; i++) {
    const px = 48.2 + (i / 40) * 11.8;
    const gy = getGroundYAt(px, 0);
    const out = stepSpringArmCamera(rig, {
      playerX: px,
      playerZ: 0,
      groundY: gy,
      camGroundY: getGroundYAt,
      cameraYaw: -Math.PI / 2,
      cameraPitch: 0.58,
      desiredDistance: 9.2,
      isDriving: false,
      isOutdoors: false,
      blockers: CAMERA_BLOCKERS,
      dt: 0.05,
    });
    assert.ok(out.focusY >= prevY - 0.001, `expected monotonic smooth climb at i=${i}, prev=${prevY}, cur=${out.focusY}`);
    if (i > 0) {
      assert.ok(Math.abs(out.focusY - prevY) < 0.45, `no discontinuous pop at x=${px.toFixed(1)} (delta=${(out.focusY - prevY).toFixed(3)})`);
    }
    prevY = out.focusY;
  }

  assert.ok(prevY > MEZZANINE_FLOOR_Y + 1.0, `camera climbed to mezzanine level (${prevY.toFixed(2)})`);
  const stairsCeil = getCameraCeilingAt(53, 0, 52, 0, 2.2);
  assert.ok(stairsCeil > 5.0, 'stair ceiling stays roomy');
});
