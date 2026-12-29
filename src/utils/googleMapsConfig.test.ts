import { describe, expect, it } from 'vitest';
import {
  buildArchipelagoBoundaries,
  buildCurvedMigrationPath,
  computeBoundsForPins,
  getLayerPinVisual,
  GOOGLE_MAPS_ATTRIBUTION_ID,
  GOOGLE_MAPS_DEFAULT_MAP_ID,
  isValidLatLng,
  resolveGoogleMapsApiKey,
} from './googleMapsConfig';

describe('googleMapsConfig', () => {
  it('validates Google Maps API key and rejects empty or placeholder strings', () => {
    expect(resolveGoogleMapsApiKey(undefined)).toBeNull();
    expect(resolveGoogleMapsApiKey('')).toBeNull();
    expect(resolveGoogleMapsApiKey('   ')).toBeNull();
    expect(resolveGoogleMapsApiKey('MY_GOOGLE_MAPS_API_KEY')).toBeNull();
    expect(resolveGoogleMapsApiKey('YOUR_API_KEY_HERE_123456')).toBeNull();
    expect(resolveGoogleMapsApiKey('short')).toBeNull();

    const sampleValid = 'AIzaSyFakeDemoKeyForUnitTest00001';
    expect(resolveGoogleMapsApiKey(`  ${sampleValid}  `)).toBe(sampleValid);
    expect(GOOGLE_MAPS_ATTRIBUTION_ID).toBe('gmp_mcp_codeassist_v1_aistudio');
    expect(GOOGLE_MAPS_DEFAULT_MAP_ID).toBe('DEMO_MAP_ID');
  });

  it('builds Hoàng Sa and Trường Sa sovereignty boundaries with accurate labels and coordinates', () => {
    const archs = buildArchipelagoBoundaries();
    expect(archs.map((a) => a.id)).toEqual(['hoang_sa', 'truong_sa']);

    const hoangSa = archs[0];
    expect(hoangSa.title).toContain('Hoàng Sa');
    expect(hoangSa.subtitle).toContain('Đà Nẵng');
    expect(hoangSa.path.length).toBeGreaterThanOrEqual(4);
    expect(hoangSa.islands.length).toBeGreaterThanOrEqual(8);

    const truongSa = archs[1];
    expect(truongSa.title).toContain('Trường Sa');
    expect(truongSa.subtitle).toContain('Khánh Hòa');
    expect(truongSa.path.length).toBeGreaterThanOrEqual(5);
    expect(truongSa.islands.length).toBeGreaterThanOrEqual(10);
  });

  it('generates smooth curved migration polyline paths preserving endpoints', () => {
    const from = { lat: 20.4463, lng: 106.3365 };
    const to = { lat: 10.7769, lng: 106.7009 };
    const pts = buildCurvedMigrationPath(from, to, 12);

    expect(pts.length).toBe(13);
    expect(pts[0].lat).toBeCloseTo(from.lat, 4);
    expect(pts[0].lng).toBeCloseTo(from.lng, 4);
    expect(pts[pts.length - 1].lat).toBeCloseTo(to.lat, 4);
    expect(pts[pts.length - 1].lng).toBeCloseTo(to.lng, 4);

    // Midpoint should curve slightly off the straight chord
    const straightMidLng = (from.lng + to.lng) / 2;
    expect(Math.abs(pts[6].lng - straightMidLng)).toBeGreaterThan(0.05);

    // Coincident points short-circuit cleanly
    expect(buildCurvedMigrationPath(from, from, 10)).toEqual([from, from]);
  });

  it('maps layer visuals and computes valid bounds excluding overseas inset pins by default', () => {
    expect(getLayerPinVisual('que_quan').shortGlyph).toBe('Q');
    expect(getLayerPinVisual('que_quan').shape).toBe('triangle');
    expect(getLayerPinVisual('noi_sinh').shortGlyph).toBe('N');
    expect(getLayerPinVisual('thanh_vien', 'residence').shortGlyph).toBe('S');
    expect(getLayerPinVisual('thanh_vien', 'workplace').shortGlyph).toBe('C');
    expect(getLayerPinVisual('di_cu').shortGlyph).toBe('D');
    expect(getLayerPinVisual('mo_phan').shape).toBe('diamond');
    expect(getLayerPinVisual('mo_phan', 'gravesite', true).shortGlyph).toBe('★');
    expect(getLayerPinVisual('tu_duong').shape).toBe('square');

    expect(isValidLatLng(21.0285, 105.8542)).toBe(true);
    expect(isValidLatLng(Number.NaN, 105)).toBe(false);
    expect(isValidLatLng(95, 105)).toBe(false);

    const bounds = computeBoundsForPins([
      { lat: 20.44, lng: 106.33, isOverseasInset: false },
      { lat: 10.77, lng: 106.7, isOverseasInset: false },
      { lat: 35.67, lng: 139.65, isOverseasInset: true },
    ]);
    expect(bounds).not.toBeNull();
    expect(bounds!.east).toBeLessThan(120);
    expect(bounds!.north).toBeGreaterThan(20.44);
    expect(bounds!.south).toBeLessThan(10.77);

    expect(computeBoundsForPins([])).toBeNull();
  });
});
