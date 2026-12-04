import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  clampCameraPan,
  clampZoom,
  computeCenteredCamera,
  computeFocusCameraOnTarget,
  computeNextZoomFromWheel,
  normalizeWheelDeltaY,
  zoomCameraAtPoint,
} from './zoomHelpers';

test('clampZoom bounds values cleanly within [min, max]', () => {
  assert.equal(clampZoom(0.1, 0.3, 1.8), 0.3);
  assert.equal(clampZoom(2.5, 0.3, 1.8), 1.8);
  assert.equal(clampZoom(0.75, 0.3, 1.8), 0.75);
});

test('computeNextZoomFromWheel zooms in on negative deltaY and out on positive deltaY', () => {
  const zoomedIn = computeNextZoomFromWheel(0.8, -100, 0.3, 1.8);
  const zoomedOut = computeNextZoomFromWheel(0.8, 100, 0.3, 1.8);
  assert.ok(zoomedIn > 0.8 && zoomedIn < 1.1);
  assert.ok(zoomedOut < 0.8 && zoomedOut > 0.55);

  const pinchIn = computeNextZoomFromWheel(0.8, -10, 0.3, 1.8, { ctrlKey: true });
  assert.ok(pinchIn > 0.8);

  assert.equal(normalizeWheelDeltaY(3, 1), 72);
});

test('zoomCameraAtPoint keeps world point under cursor strictly invariant at any zoom level', () => {
  const start = { x: 220, y: 80, zoom: 0.56 };
  const pointerX = 940;
  const pointerY = 410;

  const worldXBefore = (pointerX - start.x) / start.zoom;
  const worldYBefore = (pointerY - start.y) / start.zoom;

  const zoomed = zoomCameraAtPoint(start, 0.93, pointerX, pointerY);
  const screenXAfter = zoomed.x + worldXBefore * zoomed.zoom;
  const screenYAfter = zoomed.y + worldYBefore * zoomed.zoom;

  assert.ok(Math.abs(screenXAfter - pointerX) < 1e-6);
  assert.ok(Math.abs(screenYAfter - pointerY) < 1e-6);

  // Zooming back out at a different cursor position also preserves that cursor point
  const pointer2X = 310;
  const pointer2Y = 190;
  const w2x = (pointer2X - zoomed.x) / zoomed.zoom;
  const w2y = (pointer2Y - zoomed.y) / zoomed.zoom;
  const zoomedOut = zoomCameraAtPoint(zoomed, 0.45, pointer2X, pointer2Y);
  assert.ok(Math.abs(zoomedOut.x + w2x * zoomedOut.zoom - pointer2X) < 1e-6);
  assert.ok(Math.abs(zoomedOut.y + w2y * zoomedOut.zoom - pointer2Y) < 1e-6);
});

test('computeCenteredCamera and clampCameraPan place content within viewport bounds', () => {
  const centered = computeCenteredCamera(0.68, 1200, 690, 1100, 1100, 'center');
  assert.equal(Math.round(centered.x), Math.round((1200 - 1100 * 0.68) / 2));
  assert.equal(Math.round(centered.y), Math.round((690 - 1100 * 0.68) / 2));

  const clamped = clampCameraPan(9999, -9999, 1, 1200, 690, 1100, 1100);
  assert.ok(clamped.x <= 1200);
  assert.ok(clamped.y >= -1100);
});

test('computeFocusCameraOnTarget centers any target node coordinates in the viewport', () => {
  const cam = computeFocusCameraOnTarget({
    vpWidth: 1200,
    vpHeight: 620,
    contentWidth: 4200,
    contentHeight: 1600,
    targetCenterX: 3420,
    targetCenterY: 1180,
    targetZoom: 0.95,
  });

  const screenX = cam.x + 3420 * cam.zoom;
  const screenY = cam.y + 1180 * cam.zoom;
  assert.ok(Math.abs(screenX - 600) < 1e-4);
  assert.ok(Math.abs(screenY - 310) < 1e-4);
});
