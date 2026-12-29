import type { GeoLayerKey, GeoLocationType } from '../types/genealogy';
import {
  type ClanMapPin,
  GEO_LAYER_META,
  HOANG_SA_ARCHIPELAGO,
  HOANG_SA_BOUNDARY_COORDS,
  TRUONG_SA_ARCHIPELAGO,
  TRUONG_SA_BOUNDARY_COORDS,
} from './clanMapUtils';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export type GoogleMapTypeOption = 'roadmap' | 'terrain' | 'hybrid' | 'satellite';

export const GOOGLE_MAPS_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
export const GOOGLE_MAPS_DEFAULT_MAP_ID = 'DEMO_MAP_ID';
export const GOOGLE_MAPS_DEMO_KEY_URL =
  'https://developers.google.com/maps/demo-key?hl=vi';
export const GOOGLE_MAPS_PROHIBITED_TERRITORIES_URL =
  'https://cloud.google.com/maps-platform/terms/maps-prohibited-territories?utm_campaign=gmp_mcp_codeassist_v1_aistudio';
export const GOOGLE_MAPS_KEY_RESTRICTIONS_URL =
  'https://developers.google.com/maps/api-security-best-practices?utm_campaign=gmp_mcp_codeassist_v1_aistudio';
export const GOOGLE_MAPS_TOS_URL =
  'https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio';

/** Default framing centered over Vietnam mainland, Biển Đông, Hoàng Sa and Trường Sa. */
export const GOOGLE_MAPS_DEFAULT_CENTER: LatLngPoint = {
  lat: 15.65,
  lng: 108.85,
};

export const GOOGLE_MAPS_DEFAULT_ZOOM = 6;

export const GOOGLE_MAP_TYPE_OPTIONS: Array<{
  id: GoogleMapTypeOption;
  labelVi: string;
}> = [
  { id: 'roadmap', labelVi: 'Đường phố' },
  { id: 'terrain', labelVi: 'Địa hình' },
  { id: 'hybrid', labelVi: 'Vệ tinh + Tên' },
  { id: 'satellite', labelVi: 'Vệ tinh' },
];

const PLACEHOLDER_KEY_PATTERNS = [
  /^your_/i,
  /^my_/i,
  /^replace/i,
  /^example/i,
  /google_maps_api_key$/i,
  /^<.*>$/,
];

/**
 * Validates and normalizes the runtime Google Maps API key from env vars.
 * Returns null if unset, empty, or clearly a placeholder value so the app
 * cleanly activates the built-in Vietnam SVG fallback instead of triggering
 * failed SDK requests.
 */
export function resolveGoogleMapsApiKey(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 16) return null;
  if (PLACEHOLDER_KEY_PATTERNS.some((re) => re.test(trimmed))) return null;
  return trimmed;
}

export function getConfiguredGoogleMapsApiKey(): string | null {
  return resolveGoogleMapsApiKey(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY);
}

/**
 * Converts [lat, lng] archipelago boundary arrays into Google Maps LatLngLiteral paths.
 */
export function buildArchipelagoBoundaries(): Array<{
  id: 'hoang_sa' | 'truong_sa';
  title: string;
  subtitle: string;
  labelPosition: LatLngPoint;
  path: LatLngPoint[];
  islands: Array<{ name: string; lat: number; lng: number; showName?: boolean }>;
}> {
  return [
    {
      id: HOANG_SA_ARCHIPELAGO.id,
      title: HOANG_SA_ARCHIPELAGO.title,
      subtitle: HOANG_SA_ARCHIPELAGO.subtitle,
      labelPosition: { lat: 17.42, lng: 112.02 },
      path: HOANG_SA_BOUNDARY_COORDS.map(([lat, lng]) => ({ lat, lng })),
      islands: HOANG_SA_ARCHIPELAGO.islands.map(({ name, lat, lng, showName }) => ({
        name,
        lat,
        lng,
        showName,
      })),
    },
    {
      id: TRUONG_SA_ARCHIPELAGO.id,
      title: TRUONG_SA_ARCHIPELAGO.title,
      subtitle: TRUONG_SA_ARCHIPELAGO.subtitle,
      labelPosition: { lat: 12.12, lng: 113.75 },
      path: TRUONG_SA_BOUNDARY_COORDS.map(([lat, lng]) => ({ lat, lng })),
      islands: TRUONG_SA_ARCHIPELAGO.islands.map(({ name, lat, lng, showName }) => ({
        name,
        lat,
        lng,
        showName,
      })),
    },
  ];
}

/**
 * Generates a smooth quadratic arc between two coordinates for Layer 4 historical
 * migration polylines so overlapping North–South routes remain legible.
 */
export function buildCurvedMigrationPath(
  from: LatLngPoint,
  to: LatLngPoint,
  steps = 18
): LatLngPoint[] {
  const safeSteps = Math.max(2, Math.min(48, Math.floor(steps)));
  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  const dist = Math.hypot(dLat, dLng);
  if (dist < 0.0005) {
    return [from, to];
  }

  // Offset control point slightly westward over mainland / sea for gentle curvature
  const midLat = (from.lat + to.lat) / 2;
  const midLng = (from.lng + to.lng) / 2;
  const normOffset = Math.min(1.6, dist * 0.16);
  const ctrlLat = midLat + (-dLng / dist) * normOffset;
  const ctrlLng = midLng + (dLat / dist) * normOffset;

  const pts: LatLngPoint[] = [];
  for (let i = 0; i <= safeSteps; i += 1) {
    const t = i / safeSteps;
    const oneMinusT = 1 - t;
    const lat =
      oneMinusT * oneMinusT * from.lat +
      2 * oneMinusT * t * ctrlLat +
      t * t * to.lat;
    const lng =
      oneMinusT * oneMinusT * from.lng +
      2 * oneMinusT * t * ctrlLng +
      t * t * to.lng;
    pts.push({
      lat: Number(lat.toFixed(5)),
      lng: Number(lng.toFixed(5)),
    });
  }
  return pts;
}

export interface LayerPinVisual {
  shortGlyph: string;
  colorHex: string;
  shape: 'triangle' | 'circle' | 'diamond' | 'square';
  ariaLabel: string;
}

export function getLayerPinVisual(
  layer: GeoLayerKey,
  locationType?: GeoLocationType,
  isMartyr?: boolean
): LayerPinVisual {
  const meta = GEO_LAYER_META[layer];
  const shortGlyph = isMartyr
    ? '★'
    : layer === 'que_quan'
    ? 'Q'
    : layer === 'noi_sinh'
    ? 'N'
    : layer === 'thanh_vien'
    ? locationType === 'workplace'
      ? 'C'
      : 'S'
    : layer === 'di_cu'
    ? 'D'
    : layer === 'mo_phan'
    ? 'M'
    : 'T';

  const shape: LayerPinVisual['shape'] =
    layer === 'que_quan'
      ? 'triangle'
      : layer === 'mo_phan'
      ? 'diamond'
      : layer === 'tu_duong'
      ? 'square'
      : 'circle';

  return {
    shortGlyph,
    colorHex: meta.colorHex,
    shape,
    ariaLabel: `${meta.shortLabelVi}${isMartyr ? ' · Liệt sĩ' : ''}`,
  };
}

export function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Computes a padded LatLngBoundsLiteral for a list of pins, or null when no valid
 * pins are available.
 */
export function computeBoundsForPins(
  pins: Pick<ClanMapPin, 'lat' | 'lng' | 'isOverseasInset'>[],
  includeOverseas = false
): { north: number; south: number; east: number; west: number } | null {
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

  const latPad = Math.max(0.25, (north - south) * 0.12);
  const lngPad = Math.max(0.25, (east - west) * 0.12);

  return {
    north: Math.min(85, Number((north + latPad).toFixed(4))),
    south: Math.max(-85, Number((south - latPad).toFixed(4))),
    east: Math.min(180, Number((east + lngPad).toFixed(4))),
    west: Math.max(-180, Number((west - lngPad).toFixed(4))),
  };
}
