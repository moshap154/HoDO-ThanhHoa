export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export type CameraCenterMode = 'center' | 'top-center' | 'left-middle';

export function clampZoom(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Number(value.toFixed(4))));
}

export function normalizeWheelDeltaY(deltaY: number, deltaMode: number = 0): number {
  if (deltaMode === 1) return deltaY * 24;
  if (deltaMode === 2) return deltaY * 400;
  return deltaY;
}

export function computeNextZoomFromWheel(
  currentZoom: number,
  deltaY: number,
  min: number,
  max: number,
  options?: { ctrlKey?: boolean; deltaMode?: number }
): number {
  const normalizedDelta = normalizeWheelDeltaY(deltaY, options?.deltaMode ?? 0);
  if (normalizedDelta === 0) return clampZoom(currentZoom, min, max);
  const sensitivity = options?.ctrlKey ? 0.01 : 0.0014;
  const rawFactor = Math.exp(-normalizedDelta * sensitivity);
  const factor = Math.min(1.35, Math.max(0.75, rawFactor));
  return clampZoom(currentZoom * factor, min, max);
}

export function clampCameraPan(
  x: number,
  y: number,
  zoom: number,
  vpWidth: number,
  vpHeight: number,
  contentWidth: number,
  contentHeight: number,
  margin: number = 120
): { x: number; y: number } {
  if (vpWidth <= 0 || vpHeight <= 0 || contentWidth <= 0 || contentHeight <= 0) {
    return { x, y };
  }
  const scaledW = contentWidth * zoom;
  const scaledH = contentHeight * zoom;
  const safeMarginX = Math.min(margin, scaledW * 0.5, vpWidth * 0.45);
  const safeMarginY = Math.min(margin, scaledH * 0.5, vpHeight * 0.45);

  const minX = safeMarginX - scaledW;
  const maxX = vpWidth - safeMarginX;
  const minY = safeMarginY - scaledH;
  const maxY = vpHeight - safeMarginY;

  return {
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  };
}

export function zoomCameraAtPoint(
  camera: CameraState,
  nextZoom: number,
  pointerLocalX: number,
  pointerLocalY: number
): CameraState {
  const safeOldZoom = camera.zoom > 0 ? camera.zoom : 1;
  if (nextZoom === safeOldZoom) return camera;

  const worldX = (pointerLocalX - camera.x) / safeOldZoom;
  const worldY = (pointerLocalY - camera.y) / safeOldZoom;

  return {
    x: pointerLocalX - worldX * nextZoom,
    y: pointerLocalY - worldY * nextZoom,
    zoom: nextZoom,
  };
}

export function computeCenteredCamera(
  zoom: number,
  vpWidth: number,
  vpHeight: number,
  contentWidth: number,
  contentHeight: number,
  mode: CameraCenterMode
): CameraState {
  const scaledW = contentWidth * zoom;
  const scaledH = contentHeight * zoom;

  if (mode === 'left-middle') {
    return {
      x: 24,
      y: (vpHeight - scaledH) / 2,
      zoom,
    };
  }

  if (mode === 'top-center') {
    return {
      x: (vpWidth - scaledW) / 2,
      y: scaledH < vpHeight - 48 ? Math.max(24, (vpHeight - scaledH) / 2) : 24,
      zoom,
    };
  }

  return {
    x: (vpWidth - scaledW) / 2,
    y: (vpHeight - scaledH) / 2,
    zoom,
  };
}

export function computeFocusCameraOnTarget(params: {
  vpWidth: number;
  vpHeight: number;
  contentWidth: number;
  contentHeight: number;
  targetCenterX: number;
  targetCenterY: number;
  targetZoom: number;
}): CameraState {
  const {
    vpWidth,
    vpHeight,
    contentWidth,
    contentHeight,
    targetCenterX,
    targetCenterY,
    targetZoom,
  } = params;

  const rawX = vpWidth / 2 - targetCenterX * targetZoom;
  const rawY = vpHeight / 2 - targetCenterY * targetZoom;
  const clamped = clampCameraPan(
    rawX,
    rawY,
    targetZoom,
    vpWidth,
    vpHeight,
    contentWidth,
    contentHeight
  );

  return {
    x: clamped.x,
    y: clamped.y,
    zoom: targetZoom,
  };
}
