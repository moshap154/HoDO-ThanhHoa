import type { ClanMapPin, MigrationRouteSegment } from './clanMapUtils';
import {
  HOANG_SA_ARCHIPELAGO,
  HOANG_SA_BOUNDARY_COORDS,
  TRUONG_SA_ARCHIPELAGO,
  TRUONG_SA_BOUNDARY_COORDS,
} from './clanMapUtils';
import { buildCurvedMigrationPath, isValidLatLng } from './googleMapsConfig';

/** Live verified GoGoDuk MapLibre vector style (CORS `*`, includes Hoàng Sa & Trường Sa). */
export const GOGODUK_STYLE_URL =
  'https://map.gogoduk.com/styles/osm-bright/style.json';

export const GOGODUK_PORTAL_URL = 'https://map.gogoduk.com/';
export const GOGODUK_DOCS_URL = 'https://gogoduk.com/vi/docs';
export const GOGODUK_RATE_LIMIT_BLOG_URL =
  'https://gogoduk.com/vi/blog/nang-cap-rate-limit-180-req-phut-va-reset-00h-gio-viet-nam';

/** Default framing in MapLibre [lng, lat] order: Vietnam mainland + Hoàng Sa + Trường Sa. */
export const GOGODUK_DEFAULT_CENTER: [number, number] = [109.1, 15.2];
export const GOGODUK_DEFAULT_ZOOM = 4.6;

export interface GeoJsonLineFeature {
  type: 'Feature';
  properties: {
    id: string;
    title: string;
    periodLabel: string;
    isSelected: boolean;
  };
  geometry: {
    type: 'LineString';
    coordinates: Array<[number, number]>;
  };
}

export interface GeoJsonLineCollection {
  type: 'FeatureCollection';
  features: GeoJsonLineFeature[];
}

export interface GeoJsonPointFeature {
  type: 'Feature';
  properties: Record<string, string | number | boolean>;
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
}

export interface GeoJsonPolygonCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: {
      id: string;
      title: string;
      subtitle: string;
    };
    geometry: {
      type: 'Polygon';
      coordinates: Array<Array<[number, number]>>;
    };
  }>;
}

/**
 * Computes clockwise geographic bearing (degrees 0–360) from point A to point B.
 */
export function computeBearingDeg(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number }
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brng = (Math.atan2(y, x) * 180) / Math.PI;
  return Number(((brng + 360) % 360).toFixed(1));
}

/**
 * Builds curved GeoJSON LineStrings ([lng, lat]) for Layer 4 historical migration routes.
 */
export function buildMigrationRoutesGeoJson(
  routes: MigrationRouteSegment[],
  selectedRouteId?: string
): GeoJsonLineCollection {
  const features: GeoJsonLineFeature[] = [];
  for (const route of routes) {
    if (
      !isValidLatLng(route.fromLat, route.fromLng) ||
      !isValidLatLng(route.toLat, route.toLng)
    ) {
      continue;
    }
    const curved = buildCurvedMigrationPath(
      { lat: route.fromLat, lng: route.fromLng },
      { lat: route.toLat, lng: route.toLng },
      20
    );
    features.push({
      type: 'Feature',
      properties: {
        id: route.id,
        title: route.title,
        periodLabel: route.periodLabel,
        isSelected: route.id === selectedRouteId,
      },
      geometry: {
        type: 'LineString',
        coordinates: curved.map((pt) => [pt.lng, pt.lat]),
      },
    });
  }
  return {
    type: 'FeatureCollection',
    features,
  };
}

/**
 * Builds endpoint arrow markers for Layer 4 curved migration routes.
 */
export function buildMigrationArrowPointsGeoJson(
  routes: MigrationRouteSegment[],
  selectedRouteId?: string
): { type: 'FeatureCollection'; features: GeoJsonPointFeature[] } {
  const features: GeoJsonPointFeature[] = [];
  for (const route of routes) {
    if (
      !isValidLatLng(route.fromLat, route.fromLng) ||
      !isValidLatLng(route.toLat, route.toLng)
    ) {
      continue;
    }
    const curved = buildCurvedMigrationPath(
      { lat: route.fromLat, lng: route.fromLng },
      { lat: route.toLat, lng: route.toLng },
      18
    );
    if (curved.length < 2) continue;
    const midIdx = Math.floor(curved.length * 0.65);
    const prev = curved[Math.max(0, midIdx - 1)];
    const curr = curved[midIdx];
    features.push({
      type: 'Feature',
      properties: {
        id: route.id,
        bearing: computeBearingDeg(prev, curr),
        isSelected: route.id === selectedRouteId,
      },
      geometry: {
        type: 'Point',
        coordinates: [curr.lng, curr.lat],
      },
    });
  }
  return { type: 'FeatureCollection', features };
}

/**
 * Builds closed sovereignty reference polygons ([lng, lat]) for Hoàng Sa & Trường Sa,
 * sharing the exact same coordinate constants as the built-in SVG map.
 */
export function buildArchipelagoBoundariesGeoJson(): GeoJsonPolygonCollection {
  const closeRing = (coords: Array<[number, number]>): Array<[number, number]> => {
    const ring = coords.map(([lat, lng]): [number, number] => [lng, lat]);
    if (ring.length > 0) {
      const [firstLng, firstLat] = ring[0];
      const [lastLng, lastLat] = ring[ring.length - 1];
      if (firstLng !== lastLng || firstLat !== lastLat) {
        ring.push([firstLng, firstLat]);
      }
    }
    return ring;
  };

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {
          id: HOANG_SA_ARCHIPELAGO.id,
          title: HOANG_SA_ARCHIPELAGO.title,
          subtitle: HOANG_SA_ARCHIPELAGO.subtitle,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [closeRing(HOANG_SA_BOUNDARY_COORDS)],
        },
      },
      {
        type: 'Feature',
        properties: {
          id: TRUONG_SA_ARCHIPELAGO.id,
          title: TRUONG_SA_ARCHIPELAGO.title,
          subtitle: TRUONG_SA_ARCHIPELAGO.subtitle,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [closeRing(TRUONG_SA_BOUNDARY_COORDS)],
        },
      },
    ],
  };
}

/**
 * Computes [[west, south], [east, north]] bounds for MapLibre fitBounds.
 */
export function computeMapLibreBoundsForPins(
  pins: Pick<ClanMapPin, 'lat' | 'lng' | 'isOverseasInset'>[],
  includeOverseas = false
): [[number, number], [number, number]] | null {
  const valid = pins.filter(
    (p) => (includeOverseas || !p.isOverseasInset) && isValidLatLng(p.lat, p.lng)
  );
  if (valid.length === 0) return null;

  let north = -90;
  let south = 90;
  let east = -180;
  let west = 180;

  for (const p of valid) {
    if (p.lat > north) north = p.lat;
    if (p.lat < south) south = p.lat;
    if (p.lng > east) east = p.lng;
    if (p.lng < west) west = p.lng;
  }

  const latPad = Math.max(0.25, (north - south) * 0.14);
  const lngPad = Math.max(0.25, (east - west) * 0.14);

  return [
    [
      Math.max(-180, Number((west - lngPad).toFixed(4))),
      Math.max(-85, Number((south - latPad).toFixed(4))),
    ],
    [
      Math.min(180, Number((east + lngPad).toFixed(4))),
      Math.min(85, Number((north + latPad).toFixed(4))),
    ],
  ];
}

/**
 * Computes subtle pixel offsets [dx, dy] for pins that share nearly identical coordinates
 * (e.g., ancestral origin, birthplace, tomb, and Từ đường all in Thái Bình) so every pin
 * stays visible and individually clickable.
 */
export function computeMarkerSpreadOffsets(
  pins: Pick<ClanMapPin, 'id' | 'lat' | 'lng'>[],
  radiusPx = 28
): Record<string, [number, number]> {
  const buckets: Record<string, string[]> = {};
  for (const p of pins) {
    // Round to ~0.45° grid (~50km) so co-located/adjacent delta pins fan out cleanly at country zoom
    const key = `${(Math.round(p.lat / 0.45) * 0.45).toFixed(2)}_${(Math.round(p.lng / 0.45) * 0.45).toFixed(2)}`;
    if (!buckets[key]) buckets[key] = [];
    buckets[key].push(p.id);
  }

  const offsets: Record<string, [number, number]> = {};
  for (const ids of Object.values(buckets)) {
    if (ids.length === 1) {
      offsets[ids[0]] = [0, 0];
      continue;
    }
    const r = ids.length <= 2 ? radiusPx : radiusPx + Math.min(18, (ids.length - 2) * 5);
    ids.forEach((id, idx) => {
      const angle = (2 * Math.PI * idx) / ids.length - Math.PI / 4;
      offsets[id] = [
        Math.round(Math.cos(angle) * r),
        Math.round(Math.sin(angle) * r),
      ];
    });
  }
  return offsets;
}

/**
 * Checks whether WebGL context creation is available in the current runtime.
 * Returns false gracefully in headless/disabled environments or SSR/jsdom.
 */
export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}
