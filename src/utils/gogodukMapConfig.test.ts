import { describe, expect, it } from 'vitest';
import type { MigrationRouteSegment } from './clanMapUtils';
import {
  buildArchipelagoBoundariesGeoJson,
  buildMigrationArrowPointsGeoJson,
  buildMigrationRoutesGeoJson,
  computeBearingDeg,
  computeMapLibreBoundsForPins,
  detectWebGLSupport,
  GOGODUK_DEFAULT_CENTER,
  GOGODUK_STYLE_URL,
} from './gogodukMapConfig';

const sampleRoute: MigrationRouteSegment = {
  id: 'r_sample_1',
  title: 'Thái Bình → TP. Hồ Chí Minh',
  fromArea: 'Thái Bình',
  toArea: 'TP. Hồ Chí Minh',
  fromLat: 20.4463,
  fromLng: 106.3365,
  toLat: 10.7769,
  toLng: 106.7009,
  fromX: 0,
  fromY: 0,
  toX: 0,
  toY: 0,
  branchScope: 'Chi 1',
  periodLabel: '1975',
  verificationStatus: 'verified',
  privacy: 'public',
  isSamplePlaceholder: true,
};

describe('gogodukMapConfig', () => {
  it('uses verified GoGoDuk style URL and Vietnam + Biển Đông [lng, lat] center', () => {
    expect(GOGODUK_STYLE_URL).toBe('https://map.gogoduk.com/styles/osm-bright/style.json');
    expect(GOGODUK_DEFAULT_CENTER[0]).toBeGreaterThan(105); // lng
    expect(GOGODUK_DEFAULT_CENTER[1]).toBeGreaterThan(10); // lat
  });

  it('builds closed Hoàng Sa & Trường Sa GeoJSON polygons in [lng, lat] order', () => {
    const fc = buildArchipelagoBoundariesGeoJson();
    expect(fc.features.map((f) => f.properties.id)).toEqual(['hoang_sa', 'truong_sa']);

    for (const feat of fc.features) {
      const ring = feat.geometry.coordinates[0];
      expect(ring.length).toBeGreaterThanOrEqual(5);
      expect(ring[0]).toEqual(ring[ring.length - 1]);
      // Longitude (Vietnam sea ~110-118) must come before latitude (~7-18)
      expect(ring[0][0]).toBeGreaterThan(109);
      expect(ring[0][1]).toBeLessThan(20);
    }
  });

  it('builds curved migration GeoJSON LineStrings and directional arrow bearings', () => {
    const lines = buildMigrationRoutesGeoJson([sampleRoute], 'r_sample_1');
    expect(lines.features.length).toBe(1);
    const coords = lines.features[0].geometry.coordinates;
    expect(coords.length).toBeGreaterThan(10);
    expect(coords[0][0]).toBeCloseTo(sampleRoute.fromLng, 3);
    expect(coords[0][1]).toBeCloseTo(sampleRoute.fromLat, 3);
    expect(coords[coords.length - 1][0]).toBeCloseTo(sampleRoute.toLng, 3);
    expect(coords[coords.length - 1][1]).toBeCloseTo(sampleRoute.toLat, 3);
    expect(lines.features[0].properties.isSelected).toBe(true);

    const arrows = buildMigrationArrowPointsGeoJson([sampleRoute]);
    expect(arrows.features.length).toBe(1);
    const bearing = Number(arrows.features[0].properties.bearing);
    // Moving mostly South from Thái Bình to TP.HCM (~180 deg)
    expect(bearing).toBeGreaterThan(140);
    expect(bearing).toBeLessThan(220);

    // Direct North bearing ~0 deg
    expect(computeBearingDeg({ lat: 10, lng: 106 }, { lat: 20, lng: 106 })).toBeCloseTo(0, 0);
  });

  it('computes MapLibre bounds excluding overseas inset pins by default and detects WebGL safely', () => {
    const bounds = computeMapLibreBoundsForPins([
      { lat: 20.4463, lng: 106.3365, isOverseasInset: false },
      { lat: 10.7769, lng: 106.7009, isOverseasInset: false },
      { lat: 35.6762, lng: 139.6503, isOverseasInset: true },
    ]);
    expect(bounds).not.toBeNull();
    expect(bounds![0][0]).toBeLessThan(106.3365);
    expect(bounds![1][0]).toBeLessThan(120);
    expect(bounds![0][1]).toBeLessThan(10.7769);
    expect(bounds![1][1]).toBeGreaterThan(20.4463);
    expect(computeMapLibreBoundsForPins([])).toBeNull();

    expect(typeof detectWebGLSupport()).toBe('boolean');
  });

  it('fans out co-located pins into distinct pixel offsets while leaving isolated pins centered', async () => {
    const { computeMarkerSpreadOffsets } = await import('./gogodukMapConfig');
    const offsets = computeMarkerSpreadOffsets([
      { id: 'a', lat: 20.446, lng: 106.336 },
      { id: 'b', lat: 20.447, lng: 106.337 },
      { id: 'c', lat: 20.446, lng: 106.335 },
      { id: 'solo', lat: 10.777, lng: 106.701 },
    ]);
    expect(offsets.solo).toEqual([0, 0]);
    expect(offsets.a).not.toEqual(offsets.b);
    expect(offsets.b).not.toEqual(offsets.c);
    expect(Math.hypot(offsets.a[0], offsets.a[1])).toBeGreaterThan(10);
  });
});
